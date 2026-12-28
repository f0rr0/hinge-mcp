import { expect, test } from "bun:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { HingeClient } from "hinge-sdk";
import { feed, session } from "../../../packages/hinge-sdk/test/fixture";
import { Account } from "../src/account";
import { createServer } from "../src/server";

const peer = "fixture_peer";
const photo = {
  boundingBox: { bottomRight: { x: 1, y: 1 }, topLeft: { x: 0, y: 0 } },
  caption: "",
  cdnId: "one",
  contentId: "photo_one",
  height: 600,
  location: "",
  pHash: "",
  selfieVerified: false,
  source: "",
  sourceId: "",
  url: "https://media.hingenexus.com/image/fixture",
  width: 400,
};

function answer(position: number, response: string) {
  return {
    position,
    response,
    questionId: `question_${position}`,
    contentId: `answer_${position}`,
    type: "text",
    transcriptionMetadata: {},
    feedback: { detail: "", evaluation: "", feedbackToken: "" },
  };
}

async function withConnector<T>(
  fetch: ConstructorParameters<typeof HingeClient>[0]["fetch"],
  run: (
    call: (name: string, args?: Record<string, unknown>) => ReturnType<Client["callTool"]>,
  ) => Promise<T>,
) {
  const native = new HingeClient({ session, ...(fetch && { fetch }) });
  const account = new Account(
    session.auth.identityId,
    async () => native,
    () => {
      throw new Error("These tools do not use the message journal");
    },
  );
  const server = createServer(
    async () => account,
    async () => {
      throw new Error("The fixture is already signed in");
    },
  );
  const client = new Client({ name: "fixture", version: "1.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  await client.connect(b);
  try {
    return await run((name, args = {}) => client.callTool({ name, arguments: args }));
  } finally {
    await client.close();
    await server.close();
    account.close();
  }
}

test("the connector replaces one exact prompt and preserves the rest of the profile", async () => {
  let answers = [answer(0, "Original answer"), answer(1, "Keep this")];
  let writes = 0;
  await withConnector(
    async (url, options) => {
      switch (new URL(String(url)).pathname) {
        case "/content/v2":
          return Response.json({ content: { answers, photos: [] } });
        case "/content/v1/answers": {
          expect(options?.method).toBe("PUT");
          expect(JSON.parse(String(options?.body))).toEqual([
            { position: 0, questionId: "question_0", textAnswer: { response: "A better answer" } },
            { position: 1, questionId: "question_1", textAnswer: { response: "Keep this" } },
          ]);
          writes++;
          answers = [answer(0, "A better answer"), answer(1, "Keep this")];
          return Response.json({ version: 7 });
        }
        default:
          throw new Error("Unexpected fixture URL");
      }
    },
    async (call) => {
      const input = {
        prompt_id: "answer_0",
        current_answer: "Original answer",
        answer: "A better answer",
      };
      expect((await call("list_profile_prompts")).structuredContent).toMatchObject({
        prompts: [{ prompt_id: "answer_0", answer: "Original answer" }, { prompt_id: "answer_1" }],
      });
      const stale = await call("update_profile_prompt", {
        ...input,
        current_answer: "Out of date",
        confirm: true,
      });
      expect(stale.isError).toBe(true);
      expect(writes).toBe(0);
      expect(
        (await call("update_profile_prompt", { ...input, confirm: true })).structuredContent,
      ).toMatchObject({ status: "updated", answer: "A better answer" });
      expect(writes).toBe(1);
    },
  );
});

test("a sparse answer can be read without allowing an incomplete profile rewrite", async () => {
  let writes = 0;
  await withConnector(
    async (_url, options) => {
      if (options?.method !== "GET") writes++;
      return Response.json({
        content: {
          answers: [
            { ...answer(0, "Original answer"), feedback: null },
            { contentId: "voice", type: "voice", response: null },
          ],
        },
      });
    },
    async (call) => {
      expect((await call("list_profile_prompts")).structuredContent).toMatchObject({
        prompts: [{ prompt_id: "answer_0" }, { prompt_id: "voice" }],
      });
      const result = await call("update_profile_prompt", {
        prompt_id: "answer_0",
        current_answer: "Original answer",
        answer: "New answer",
        confirm: true,
      });
      expect(result.structuredContent).toMatchObject({
        error: expect.stringContaining("preserve"),
      });
      expect(writes).toBe(0);
    },
  );
});

test("a Discover photo without Like metadata can be listed but cannot be sent", async () => {
  const paths: string[] = [];
  await withConnector(
    async (url) => {
      const path = new URL(String(url)).pathname;
      paths.push(path);
      if (path === "/rec/v2") return feed(peer);
      if (path === "/content/v2/public")
        return Response.json([
          {
            userId: peer,
            content: {
              photos: [
                { url: photo.url, contentId: photo.contentId, caption: null },
                { url: photo.url },
              ],
              answers: [{ response: "Hello", transcriptionMetadata: null }],
            },
          },
        ]);
      if (path === "/user/v3/public")
        return Response.json([
          {
            userId: peer,
            profile: {
              firstName: "Alex",
              lastName: null,
              location: { name: null },
              screenshotProtected: null,
            },
          },
        ]);
      throw new Error("Unexpected request");
    },
    async (call) => {
      expect((await call("get_discover_profile")).structuredContent).toMatchObject({
        profile: { name: "Alex", answers: [{ answer: "Hello" }] },
        photos: [{ photo_id: photo.contentId }],
      });
      const result = await call("send_photo_like", {
        profile_id: peer,
        photo_id: photo.contentId,
        confirm: true,
      });
      expect(result.structuredContent).toMatchObject({
        error: expect.stringContaining("missing details"),
      });
      expect(paths).toEqual(["/rec/v2", "/content/v2/public", "/user/v3/public"]);
    },
  );
});

test.each([undefined, "Where was that hike?"])(
  "the connector sends one Like on the selected photo with comment %s",
  async (comment) => {
    let decks = 0;
    let reviews = 0;
    let ratings = 0;
    await withConnector(
      async (url, options) => {
        switch (new URL(String(url)).pathname) {
          case "/rec/v2":
            expect(++decks).toBe(1);
            return feed(peer);
          case "/content/v2/public":
            return Response.json([{ userId: peer, content: { photos: [photo], answers: [] } }]);
          case "/user/v3/public":
            return Response.json([
              {
                userId: peer,
                profile: {
                  age: 30,
                  firstName: "Alex",
                  lastName: "",
                  height: 170,
                  location: { name: "Example neighborhood" },
                },
              },
            ]);
          case "/likelimit":
            return Response.json({
              freeSuperlikeExpiration: "",
              freeSuperlikesLeft: 0,
              likesLeft: 2,
              skipUndosLeft: 0,
              snoozesLeft: 0,
              superlikesLeft: 0,
            });
          case "/flag/textreview": {
            expect(JSON.parse(String(options?.body))).toEqual({
              receiverId: peer,
              text: comment,
            });
            reviews++;
            return Response.json({ hcmRunId: "fixture_review", isHarmful: false });
          }
          case "/rate/v2/initiate": {
            expect(JSON.parse(String(options?.body))).toMatchObject({
              subjectId: peer,
              rating: comment ? "note" : "like",
              ratingToken: "ticket",
              initiatedWith: "standard",
              content: {
                photo: { contentId: photo.contentId, url: photo.url },
                ...(comment && { comment }),
              },
              ...(comment && { hcmRunId: "fixture_review" }),
            });
            ratings++;
            return Response.json({ limit: null });
          }
          default:
            throw new Error("Unexpected fixture URL");
        }
      },
      async (call) => {
        const target = {
          profile_id: peer,
          photo_id: photo.contentId,
          ...(comment && { comment }),
          confirm: true,
        };
        expect((await call("get_discover_profile")).structuredContent).toMatchObject({
          profile: { id: peer, name: "Alex" },
          photos: [{ photo_id: photo.contentId }],
        });
        expect((await call("send_photo_like", { ...target, photo_id: "elsewhere" })).isError).toBe(
          true,
        );
        expect(ratings).toBe(0);
        expect((await call("send_photo_like", target)).structuredContent).toMatchObject({
          status: "accepted",
          profile_id: peer,
          photo_id: photo.contentId,
        });
        expect((await call("send_photo_like", target)).isError).toBe(true);
        expect(reviews).toBe(comment ? 1 : 0);
        expect(ratings).toBe(1);
      },
    );
  },
);
