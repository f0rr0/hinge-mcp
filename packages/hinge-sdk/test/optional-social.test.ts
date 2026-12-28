import { expect, test } from "bun:test";
import spec from "../openapi/hinge.openapi.json";
import { HingeClient } from "../src";
import { validate } from "../src/contracts";
import { feedInput, session } from "./fixture";

test("each display field can be omitted or null, including on newly captured profiles", () => {
  const profile =
    spec.paths["/user/v3/public"].post.responses[200].content["application/json"].schema.items
      .properties.profile;
  const content =
    spec.paths["/content/v2/public"].post.responses[200].content["application/json"].schema.items
      .properties.content;
  for (const model of [
    profile,
    profile.properties.location,
    content,
    content.properties.answers.items,
  ]) {
    validate(model, {}, "empty display fields");
    for (const name of Object.keys(model.properties)) {
      validate(model, { [name]: null }, `nullable display field ${name}`);
    }
  }
});

test("recommendations can omit preview and include enhancements without losing ticket validation", async () => {
  const subject = {
    subjectId: "peer",
    ratingToken: "ticket",
    enhancements: { secondChance: {} },
    pairing: { sender: { name: "Example" } },
  };
  const feed = { id: 1, origin: "compatibles", permission: "feeds_standard", subjects: [subject] };
  let response: unknown = { feeds: [feed], activePills: [] };
  const client = new HingeClient({ session, fetch: async () => Response.json(response) });
  try {
    const read = () => client.read("getRecommendations", feedInput);
    expect((await read()).data.feeds[0]?.subjects[0]).toEqual(subject);
    for (const value of [
      { ...subject, subjectId: null },
      { ...subject, ratingToken: null },
      { ...subject, enhancements: 42 },
    ]) {
      response = { feeds: [{ ...feed, subjects: [value] }], activePills: [] };
      await expect(read()).rejects.toThrow("Invalid getRecommendations response");
    }
  } finally {
    client.close();
  }
});

test("non-photo Likes and matches without sent content preserve identity and eligibility checks", async () => {
  const match = {
    subjectId: "peer",
    isHidden: false,
    chatEnded: false,
    chatEndedByMe: false,
    showLaneNudge: false,
    sentContent: null,
  };
  const like = {
    subjectId: "peer",
    playerId: session.auth.identityId,
    rating: { content: [{ prompt: { answer: "Hello" } }] },
  };
  let response: unknown = like;
  const client = new HingeClient({ session, fetch: async () => Response.json(response) });
  const input = { path: { subjectId: "peer" } };
  try {
    expect((await client.read("getLikeSubject", input)).data).toEqual(like);
    response = { ...like, playerId: null };
    await expect(client.read("getLikeSubject", input)).rejects.toThrow(
      "Invalid getLikeSubject response",
    );
    response = match;
    expect((await client.read("getConnectionDetail", input)).data).toEqual(match);
    response = { ...match, chatEnded: null };
    await expect(client.read("getConnectionDetail", input)).rejects.toThrow(
      "Invalid getConnectionDetail response",
    );
  } finally {
    client.close();
  }
});
