import { expect, test } from "bun:test";
import { HingeClient } from "../src";
import { connection, session } from "./fixture";

test("documented transitions have no SDK dispatch", async () => {
  const client = new HingeClient({
    session,
    fetch: async () => {
      throw new Error("unexpected network call");
    },
  });
  for (const operation of [
    "logoutAccount",
    "repeatProfiles",
    "getIdVerificationStatus",
    "getAppealNoticeCopy",
    "getAppealStatus",
  ]) {
    await expect(client.read(operation as never)).rejects.toThrow("Unsupported Hinge operation");
  }
  await expect(
    client.write("submitAccountAppeal" as never, { confirm: true } as never),
  ).rejects.toThrow("Unsupported Hinge operation");
});

test("scoped chat writes consume an exact connection observation", async () => {
  const subjectId = "fixture_match";
  const detail = { path: { subjectId } };
  const unhide = { confirm: true, body: { subjectId } } as const;
  const mute = { confirm: true, body: { senderId: subjectId, enabled: false } } as const;
  const writes: unknown[] = [];
  let hidden = false;
  const client = new HingeClient({
    session,
    fetch: async (url, init) => {
      const request = new Request(url, init);
      const path = new URL(request.url).pathname;
      if (path === `/connection/subject/${subjectId}`) return connection(subjectId, { hidden });
      writes.push([request.method, path, await request.json()]);
      return new Response(null, { status: 204 });
    },
  });
  await client.read("getConnectionDetail", detail);
  await expect(client.write("unhideConnection", unhide)).rejects.toThrow(
    "eligible connection detail",
  );
  hidden = true;
  await client.read("getConnectionDetail", detail);
  await expect(
    client.write("setChatNotificationSettings", {
      ...mute,
      body: { ...mute.body, senderId: "other" },
    }),
  ).rejects.toThrow("eligible connection detail");
  expect((await client.write("unhideConnection", unhide)).status).toBe(204);
  await expect(client.write("setChatNotificationSettings", mute)).rejects.toThrow(
    "eligible connection detail",
  );
  await client.read("getConnectionDetail", detail);
  await client.write("setChatNotificationSettings", mute);
  expect(writes).toEqual([
    ["PUT", "/connection/unhide", unhide.body],
    ["POST", "/notification/v1/settings/chat", mute.body],
  ]);
});
