import { expect, test } from "bun:test";
import { HingeClient } from "../src";
import type { RequestBody } from "../src/contracts";
import { connection, feed, feedInput, session } from "./fixture";

const approval = { confirm: true } as const;
const peer = "fixture_peer";
const limits = {
  freeSuperlikeExpiration: "",
  freeSuperlikesLeft: 0,
  likesLeft: 2,
  skipUndosLeft: -1,
  snoozesLeft: 0,
  superlikesLeft: 0,
};

test("photo authorization keeps the wire shape and photo credentials out of session storage", async () => {
  const grant = {
    expires: new Date(Date.now() + 60_000).toISOString(),
    key: "fixture-upload-key",
    timestamp: "1234567890",
    token: "fixture-upload-token",
  };
  const body = { params: { phash: "fixture-phash", tags: "fixture-photo" } };
  let calls = 0;
  const client = new HingeClient({
    session,
    fetch: async (input, init) => {
      calls++;
      const request = new Request(input, init);
      expect(new URL(request.url).pathname).toBe("/cdn/token");
      expect(request.method).toBe("POST");
      expect(await request.json()).toEqual(body);
      return Response.json(grant);
    },
  });
  await expect(
    client.write("authorizePhotoUpload", { body, confirm: false } as never),
  ).rejects.toThrow("confirmation");
  expect((await client.write("authorizePhotoUpload", { ...approval, body })).data).toEqual(grant);
  expect(JSON.stringify(client.snapshot())).not.toContain(grant.token);
  expect(calls).toBe(1);
});

test("removal uses the exact verified active connection and consumes the attempt", async () => {
  const writes: unknown[] = [];
  let subjectId = "other";
  let ended = false;
  const body = {
    created: "2026-11-30T00:00:00Z",
    origin: "connection",
    rating: "block",
    ratingId: "fixture-removal",
    secondChanceEligible: true,
    sessionId: session.device.sessionId,
    subjectId: peer,
  } as const;
  const client = new HingeClient({
    session,
    fetch: async (input, init) => {
      const request = new Request(input, init);
      const path = new URL(request.url).pathname;
      if (path === "/rate/v1/match") {
        writes.push(await request.json());
        return Response.json({ limit: null });
      }
      expect(path).toBe(`/connection/subject/${peer}`);
      return connection(subjectId, { ended });
    },
  });
  const options = { ...approval, body };
  await expect(client.write("removeMatch", options)).rejects.toThrow("active connection detail");
  await expect(client.read("getConnectionDetail", { path: { subjectId: peer } })).rejects.toThrow(
    "identity mismatch",
  );
  subjectId = peer;
  ended = true;
  await client.read("getConnectionDetail", { path: { subjectId: peer } });
  await expect(client.write("removeMatch", options)).rejects.toThrow("active connection detail");
  ended = false;
  await client.read("getConnectionDetail", { path: { subjectId: peer } });
  await expect(
    client.write("removeMatch", {
      ...options,
      body: { ...body, rating: "end" },
    } as never),
  ).rejects.toThrow("request body");
  await client.write("removeMatch", options);
  await client.read("getConnectionDetail", { path: { subjectId: peer } });
  await expect(client.write("removeMatch", options)).rejects.toThrow("already been attempted");
  expect(writes).toEqual([body]);
});

test("undo consumes one allowance for the most recent acknowledged skip", async () => {
  const writes: unknown[] = [];
  let ticket = "ticket";
  let ratings = 0;
  const client = new HingeClient({
    session,
    fetch: async (input, init) => {
      const request = new Request(input, init);
      switch (new URL(request.url).pathname) {
        case "/likelimit":
          return Response.json(limits);
        case "/rec/v2":
          return feed(peer, ticket);
        case "/rate/v2/initiate":
          ratings++;
          return Response.json({ limit: null });
        case "/likelimit/consume":
          writes.push(await request.json());
          return Response.json(limits);
        default:
          throw new Error("Unexpected fixture endpoint");
      }
    },
  });
  const undo = { ...approval, expectedSubjectId: peer, body: { skipUndos: 1 } } as const;
  await expect(client.write("consumeSkipUndo", undo)).rejects.toThrow("acknowledged skip");
  await client.read("getRecommendations", feedInput);
  const skip: RequestBody<"rateOrSkipUser"> = {
    created: "2026-11-30T00:00:00Z",
    hasPairing: false,
    origin: "compatibles",
    rating: "skip",
    ratingId: "fixture-rating",
    ratingToken: ticket,
    sessionId: session.device.sessionId,
    subjectId: peer,
  };
  await client.write("rateOrSkipUser", { ...approval, body: skip });
  await expect(client.write("consumeSkipUndo", undo)).rejects.toThrow("current Like limit");
  await client.read("getLikeLimit");
  await expect(
    client.write("consumeSkipUndo", { ...undo, expectedSubjectId: "other" }),
  ).rejects.toThrow("acknowledged skip");
  await expect(
    client.write("consumeSkipUndo", { ...undo, body: { skipUndos: 2 } } as never),
  ).rejects.toThrow("request body");
  expect((await client.write("consumeSkipUndo", undo)).data.skipUndosLeft).toBe(-1);
  await expect(client.write("consumeSkipUndo", undo)).rejects.toThrow("acknowledged skip");
  expect(writes).toEqual([{ skipUndos: 1 }]);
  await client.read("getRecommendations", feedInput);
  await expect(client.write("rateOrSkipUser", { ...approval, body: skip })).rejects.toThrow(
    "already been attempted",
  );
  ticket = "restored-ticket";
  await client.read("getRecommendations", feedInput);
  await expect(
    client.write("rateOrSkipUser", { ...approval, body: { ...skip, ratingToken: ticket } }),
  ).rejects.toThrow("already been attempted");
  await client.write("rateOrSkipUser", {
    ...approval,
    body: { ...skip, ratingToken: ticket, ratingId: "restored-rating" },
  });
  expect(ratings).toBe(2);
});

test("Like detail verifies the account and grants an exact incoming Like outside the visible queue", async () => {
  let owner = "incorrect_account";
  let accepts = 0;
  const client = new HingeClient({
    session,
    fetch: async (input, init) => {
      const request = new Request(input, init);
      if (request.method === "POST") {
        accepts++;
        return Response.json({ limit: { likes: 2 } });
      }
      return Response.json({
        created: "2026-11-30T00:00:00Z",
        initiatedWith: "standard",
        playerId: owner,
        rating: { content: [] },
        source: "boost",
        subjectId: peer,
        viewToken: "fixture-view",
      });
    },
  });
  const accept: RequestBody<"respondToRate"> = {
    created: "2026-11-30T00:00:00Z",
    initiatedWith: "standard",
    origin: "like",
    rating: "like",
    ratingId: "fixture-rating",
    sessionId: session.device.sessionId,
    sortType: "recommended",
    subjectId: peer,
  };
  await expect(client.read("getLikeSubject", { path: { subjectId: peer } })).rejects.toThrow(
    "identity mismatch",
  );
  await expect(client.write("respondToRate", { ...approval, body: accept })).rejects.toThrow(
    "incoming Like",
  );
  owner = session.auth.identityId;
  await client.read("getLikeSubject", { path: { subjectId: peer } });
  await client.write("respondToRate", { ...approval, body: accept });
  expect(accepts).toBe(1);
});

test("Boost activates only from a known owned balance with no active Boost", async () => {
  let active = true;
  let remaining = 0;
  let activations = 0;
  const start = new Date().toISOString();
  const end = new Date(Date.now() + 3600_000).toISOString();
  const client = new HingeClient({
    session,
    fetch: async (input, init) => {
      const request = new Request(input, init);
      switch (new URL(request.url).pathname) {
        case "/store/boost":
          return Response.json({ remaining });
        case "/boost":
          return Response.json(active ? { start, end, type: 1 } : {});
        case "/store/boost/activate":
          activations++;
          expect(request.method).toBe("POST");
          expect(await request.text()).toBe("");
          return Response.json({ start, end, remaining: 1 });
        default:
          throw new Error("Unexpected fixture endpoint");
      }
    },
  });
  await expect(client.write("activateBoost", approval)).rejects.toThrow("owned balance");
  await client.read("getStoreBoost");
  await client.read("getBoost");
  await expect(client.write("activateBoost", approval)).rejects.toThrow("owned balance");
  remaining = 2;
  await client.read("getStoreBoost");
  await expect(client.write("activateBoost", approval)).rejects.toThrow("no active Boost");
  active = false;
  await client.read("getBoost");
  expect((await client.write("activateBoost", approval)).data).toEqual({
    start,
    end,
    remaining: 1,
  });
  await expect(client.write("activateBoost", approval)).rejects.toThrow("no active Boost");
  expect(activations).toBe(1);
});
