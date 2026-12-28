import { expect, test } from "bun:test";
import { mkdtemp, rm, stat, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HingeClient, label, loadSession, newSession, presentProfile, saveSession } from "../src";
import { connection, feed, feedInput, session } from "./fixture";

test("reads preserve wire JSON, voice request shape and authority; invalid targets do not dispatch", async () => {
  const requests: Request[] = [];
  const client = new HingeClient({
    session,
    fetch: async (input, init) => {
      requests.push(new Request(input, init));
      return Response.json({
        url: "https://media.hingenexus.com/video/fixture",
        newServerField: 9,
      });
    },
  });
  const result = await client.read("authorizeVoiceNotePlayback", {
    body: { subjectId: "peer", cdnId: "voice" },
  });
  expect(requests[0]?.url).toBe("https://prod-api.hingeaws.net/cdn/v1/token/connection-asset-url");
  expect(requests[0]?.headers.get("authorization")).toBe("Bearer fixture-token");
  expect(requests[0]?.headers.get("accept-encoding")).toBe("gzip, deflate, br");
  expect(requests[0]?.headers.get("x-hinge-request-id")).toMatch(
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/,
  );
  expect(await requests[0]?.json()).toEqual({
    subjectId: "peer",
    cdnId: "voice",
  });
  expect(result.data).toMatchObject({ newServerField: 9 });
  await expect(
    client.read("getConnectionDetail", { path: { subjectId: "../me" } }),
  ).rejects.toThrow("path identifier");
  await expect(
    client.read("authorizeVoiceNotePlayback", {
      body: { subjectId: "", cdnId: "voice", extra: true },
    } as never),
  ).rejects.toThrow("request body");
  expect(requests).toHaveLength(1);
});

test("match videos can omit the prompt ID and top-left x coordinate", async () => {
  const video = {
    boundingBox: { bottomRight: { x: 1, y: 1 }, topLeft: {} },
    cdnId: "fixture-video",
    contentId: "fixture-content",
    thumbnail: "https://media.hingenexus.com/thumb",
    url: "https://media.hingenexus.com/video",
  };
  const match = { ...(await connection("peer").json()), sentContent: [{ video }] };
  const client = new HingeClient({
    session,
    fetch: async (url) =>
      new URL(String(url)).pathname === "/connection/v2"
        ? Response.json({ connections: [match], viewToken: "fixture", yourTurnMatchLimit: 8 })
        : Response.json(match),
  });
  expect(
    (await client.read("listConnections")).data.connections[0]?.sentContent?.[0]?.video,
  ).toEqual(video);
  expect(
    (await client.read("getConnectionDetail", { path: { subjectId: "peer" } })).data
      .sentContent?.[0]?.video,
  ).toEqual(video);
});

test("recommendation cache preserves exact validators across order and mutation", async () => {
  const seen: (string | null)[] = [];
  const client = new HingeClient({
    session,
    fetch: async (_url, init) => {
      seen.push(new Headers(init?.headers).get("if-none-match"));
      if (seen.length === 1) {
        return Response.json(
          { feeds: [], activePills: [], cacheControl: null },
          { headers: { etag: '"page-v1"', "cache-control": "max-age=0" } },
        );
      }
      return new Response(null, { status: 304, headers: { "cache-control": "max-age=60" } });
    },
  });
  const { body } = feedInput;
  const first = await client.read("getRecommendations", { body });
  first.headers.set("etag", "changed-by-caller");
  const second = await client.read("getRecommendations", {
    body: {
      newHere: body.newHere,
      activeToday: body.activeToday,
      filterCircleMembers: body.filterCircleMembers,
      playerId: body.playerId,
    },
  });
  expect(second.status).toBe(304);
  expect(second.data).toEqual(first.data);
  await expect(
    client.read("getRecommendations", { body, signal: AbortSignal.abort() }),
  ).rejects.toThrow();
  expect(seen).toEqual([null, '"page-v1"']);
});

test.each([433, 460])(
  "Standouts revalidates with ETag and preserves HTTP %i if the body drops",
  async (status) => {
    const requests: Headers[] = [];
    const standouts = {
      expiration: "fixture",
      standouts: [],
      status: "fixture",
      viewToken: "fixture",
    };
    const client = new HingeClient({
      session,
      fetch: async (_url, init) => {
        requests.push(new Headers(init?.headers));
        if (requests.length === 1) return Response.json(standouts, { headers: { etag: '"v1"' } });
        if (requests.length === 2) return new Response(null, { status: 304 });
        const body = new ReadableStream({
          start: (controller) => controller.error(new Error("dropped")),
        });
        return new Response(body, { status, headers: { "retry-after": "120" } });
      },
    });
    await client.read("getStandouts");
    expect((await client.read("getStandouts")).data).toEqual(standouts);
    expect(requests[1]?.get("etag")).toBe('"v1"');
    expect(requests[1]?.has("if-none-match")).toBe(false);
    await expect(client.read("getPermissions")).rejects.toMatchObject({
      retryAfter: "120",
      response: { status },
    });
    await expect(client.read("getPermissions")).rejects.toThrow("stopped");
    expect(requests).toHaveLength(3);
  },
);

test("native sparse PATCH preserves omitted preferences and account settings", async () => {
  const calls: unknown[] = [];
  const client = new HingeClient({
    session,
    fetch: async (url, init) => {
      const request = new Request(url, init);
      expect(request.method).toBe("PATCH");
      expect(init?.keepalive).toBe(false);
      calls.push(await request.json());
      return request.url.endsWith("/selected")
        ? Response.json({ genderPreferenceId: 1 }, { status: 202 })
        : Response.json({});
    },
  });
  await client.write("updateSelfPreferences", {
    confirm: true,
    body: [{ distanceFilterType: 2, distancePolygon: [[73, 20]], selfieVerifiedV2: 1 }],
  });
  await client.write("updateSelfProfile", { confirm: true, body: { paused: false } });
  await expect(
    client.write("updateSelfPreferences", {
      confirm: true,
      body: [{ distanceFilterType: 2, maxDistance: 20 }],
    }),
  ).rejects.toThrow("Conflicting");
  await expect(
    client.write("updateSelfPreferences", {
      confirm: true,
      body: [{ genderedAgeRanges: { 1: { min: 35, max: 25 } } }],
    }),
  ).rejects.toThrow("minimum exceeds");
  expect(calls).toEqual([
    [{ distanceFilterType: 2, distancePolygon: [[73, 20]], selfieVerifiedV2: 1 }],
    { paused: false },
  ]);
});

test("redirects stay on the originating request", async () => {
  const initializations: (RequestInit | undefined)[] = [];
  const client = new HingeClient({
    session,
    fetch: async (_url, init) => {
      initializations.push(init);
      return new Response(null, {
        status: 307,
        headers: { location: "https://elsewhere.invalid/redirect" },
      });
    },
  });
  await expect(client.read("getPermissions")).rejects.toThrow("307");
  await expect(client.read("getPermissions")).rejects.toThrow("stopped");
  expect(initializations).toHaveLength(1);
  expect(initializations[0]?.redirect).toBe("manual");
});

test("a cancelled or ineligible write does not dispatch; unknown outcome stops subsequent writes", async () => {
  let attempts = 0;
  const client = new HingeClient({
    session,
    fetch: async () => {
      attempts++;
      throw new Error("fixture timeout");
    },
  });
  const body = { subjectId: "fixture_peer" };
  await expect(
    client.write("putConnectionHide", { body, confirm: false } as never),
  ).rejects.toThrow("confirmation");
  await expect(
    client.write("putConnectionHide", {
      body,
      confirm: true,
      signal: AbortSignal.abort(),
    }),
  ).rejects.toBeDefined();
  expect(attempts).toBe(0);
  await expect(client.write("putConnectionHide", { body, confirm: true })).rejects.toThrow(
    "fixture timeout",
  );
  await expect(client.write("putConnectionHide", { body, confirm: true })).rejects.toThrow(
    "stopped",
  );
  expect(attempts).toBe(1);
});

test("login accepts sparse methods and auth metadata but still requires explicit SMS v2", async () => {
  for (const enabled of [false, true]) {
    const requests: string[] = [];
    const client = new HingeClient({
      session: newSession(),
      fetch: async (url) => {
        const path = new URL(String(url)).pathname;
        requests.push(path);
        if (path === "/login/config")
          return Response.json({
            auth: {
              signIn: {
                methods: [{ name: "other" }, { name: "sms", detail: enabled ? "v2" : null }],
              },
            },
          });
        if (path === "/auth/sms/v2/initiate") return new Response(null);
        if (path === "/identity/install") return Response.json({}, { status: 201 });
        return Response.json({ ...session.auth, migratedUser: null });
      },
    });
    try {
      const attempt = client.signInWithSms("+12025550123", async () => "123456");
      if (enabled) {
        await attempt;
        expect(client.snapshot().auth).toEqual(session.auth);
      } else {
        await expect(attempt).rejects.toThrow("SMS v2");
        expect(requests).toEqual(["/login/config"]);
      }
    } finally {
      client.close();
    }
  }
});

test("SMS actions carry only the configured installation context and persist auth with cookies", async () => {
  const signedOut = { ...newSession(), pendingPhoneHash: "a".repeat(64) };
  const { device } = signedOut;
  const sends: Request[] = [];
  const client = new HingeClient({
    session: signedOut,
    fetch: async (input, init) => {
      const request = new Request(input, init);
      sends.push(request);
      switch (new URL(request.url).pathname) {
        case "/login/config":
          return Response.json({
            auth: {
              signIn: { methods: [{ name: "sms", detail: "v2" }] },
              signUp: { methods: [] },
            },
            treatments: [],
          });
        case "/auth/sms/v2/initiate":
          return new Response(null, {
            headers: {
              "set-cookie": "fixture=state; Secure; Path=/; Max-Age=36000",
            },
          });
        case "/identity/install":
          return Response.json({}, { status: 201 });
        default:
          return Response.json({
            ...session.auth,
            returningUser: true,
            migratedUser: false,
          });
      }
    },
  });
  const start = { deviceId: device.deviceId, phoneNumber: "+15555550123" };
  await expect(client.write("initiateSmsLogin", { confirm: true, body: start })).rejects.toThrow(
    "Read login config",
  );
  await client.signInWithSms(start.phoneNumber, async () => {
    expect(client.snapshot()).toMatchObject({ installed: true, auth: null });
    await expect(client.signInWithSms(start.phoneNumber, async () => "123456")).rejects.toThrow(
      "already in progress",
    );
    await expect(
      client.write("submitSmsOtp", {
        confirm: true,
        body: { ...start, phoneNumber: "+15555550124", installId: device.installId, otp: "123456" },
      }),
    ).rejects.toThrow("phone used");
    return "123456";
  });
  expect(sends.map((request) => new URL(request.url).pathname)).toEqual([
    "/login/config",
    "/auth/sms/v2/initiate",
    "/identity/install",
    "/auth/sms/v2",
  ]);
  expect(sends.every((request) => !request.headers.has("authorization"))).toBe(true);
  expect(sends[2]?.headers.get("cookie")).toBe("fixture=state");
  expect(sends[3]?.headers.get("x-install-id")).toBe(device.installId);
  const directory = await mkdtemp(join(tmpdir(), "hinge-test-"));
  const path = join(directory, "session.json");
  try {
    await saveSession(path, client.snapshot());
    expect((await stat(path)).mode & 0o777).toBe(0o600);
    const restored = await loadSession(path);
    expect(restored.auth).toEqual(session.auth);
    expect(restored.pendingPhoneHash).toBeUndefined();
    expect(restored.cookies).toHaveLength(1);
    const link = join(directory, "link.json");
    await symlink(path, link);
    await expect(loadSession(link)).rejects.toBeDefined();
    await expect(saveSession(link, restored)).rejects.toThrow("Unsafe");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("device email verification uses only the case and device from the current login", async () => {
  const clientSession = newSession(session.device);
  const { deviceId, installId } = clientSession.device;
  const client = new HingeClient({
    session: clientSession,
    fetch: async (url, init) => {
      const request = new Request(url, init);
      switch (new URL(request.url).pathname) {
        case "/login/config":
          return Response.json({
            auth: { signIn: { methods: [{ name: "sms", detail: "v2" }] }, signUp: { methods: [] } },
            treatments: [],
          });
        case "/auth/sms/v2/initiate":
          return new Response(null);
        case "/identity/install":
          return Response.json({}, { status: 201 });
        case "/auth/sms/v2":
          return Response.json(
            { caseId: "fixture-case", email: "private@example.test" },
            { status: 412 },
          );
        case "/auth/device/validate":
          expect(request.headers.has("authorization")).toBe(false);
          expect(await request.json()).toEqual({
            caseId: "fixture-case",
            deviceId,
            installId,
            code: "582914",
          });
          return Response.json({ ...session.auth, returningUser: false });
        default:
          throw new Error("Unexpected request");
      }
    },
  });
  try {
    const body = { caseId: "unbound-case", deviceId, installId, code: "582914" };
    await expect(
      client.write("validateDeviceAuthChallenge", { confirm: true, body }),
    ).rejects.toThrow("challenge issued");
    await client.signInWithSms(
      "+15555550123",
      async () => "123456",
      async (email) => {
        expect(email).toBe("p***@example.test");
        expect(client.snapshot().auth).toBeNull();
        await expect(client.read("getLoginConfig")).rejects.toThrow("stopped");
        await expect(
          client.write("validateDeviceAuthChallenge", { confirm: true, body }),
        ).rejects.toThrow("challenge issued");
        return "582914";
      },
    );
    expect(client.snapshot().auth).toEqual(session.auth);
    await expect(
      client.write("validateDeviceAuthChallenge", {
        confirm: true,
        body: { ...body, caseId: "fixture-case" },
      }),
    ).rejects.toThrow("challenge issued");
  } finally {
    client.close();
  }
});

test("public profiles can omit screenshotProtected and hide traits without losing validation", async () => {
  const profile = {
    firstName: "Alex",
    lastName: "",
    age: 30,
    height: 178,
    location: { name: "Example" },
  };
  const input = { body: { ids: ["peer"], viewToken: "view" } };
  let fields: Record<string, unknown> = {};
  const client = new HingeClient({
    session,
    fetch: async () => Response.json([{ userId: "peer", profile: { ...profile, ...fields } }]),
  });
  try {
    const read = () => client.read("getPublicProfiles", input);
    expect((await read()).data[0]?.profile).toEqual(profile);
    fields = { screenshotProtected: true, educations: null, hometown: null, drinking: null };
    expect((await read()).data[0]?.profile).toMatchObject(fields);
    fields = { screenshotProtected: "false" };
    await expect(read()).rejects.toThrow("/0/profile/screenshotProtected");
    fields = { educations: [42] };
    await expect(read()).rejects.toThrow("/0/profile/educations");
  } finally {
    client.close();
  }
});

test("profile presentation uses verified enum labels and leaves unknown IDs numeric", () => {
  expect(label("Drinking", 1)).toBe("Yes");
  expect(label("Drinking", 3)).toBe("No");
  expect(label("Drinking", 999)).toBe(999);
  const shown = presentProfile({
    userId: "fixture_peer",
    profile: {
      firstName: "Example",
      lastName: "",
      age: 30,
      height: 178,
      screenshotProtected: false,
      location: { name: "Example" },
      drinking: 1,
      politics: 999,
    },
  });
  expect(shown.traits).toMatchObject({ Drinking: "Yes", Politics: 999 });
  expect(shown.heightCm).toBe(178);
});

test("rating requires a current native ticket and only dispatches once", async () => {
  const paths: string[] = [];
  const client = new HingeClient({
    session,
    fetch: async (url) => {
      const path = new URL(url.toString()).pathname;
      paths.push(path);
      if (path === "/rec/v2") return feed("peer");
      return Response.json({ limit: null });
    },
  });
  const body = {
    created: "2026-11-30T00:00:00Z",
    hasPairing: false,
    origin: "compatibles",
    rating: "skip",
    ratingId: "request",
    ratingToken: "ticket",
    sessionId: session.device.sessionId,
    subjectId: "peer",
  };
  await expect(client.write("rateOrSkipUser", { confirm: true, body })).rejects.toThrow(
    "recommendation ticket",
  );
  await client.read("getRecommendations", feedInput);
  await expect(
    client.write("rateOrSkipUser", { confirm: true, body: { ...body, subjectId: "other" } }),
  ).rejects.toThrow("recommendation ticket");
  expect((await client.write("rateOrSkipUser", { confirm: true, body })).status).toBe(200);
  await expect(client.write("rateOrSkipUser", { confirm: true, body })).rejects.toThrow(
    "already been attempted",
  );
  expect(paths).toEqual(["/rec/v2", "/rate/v2/initiate"]);
});

test("a note is bound to the submitted review text even when the response echoes other text", async () => {
  let ratings = 0;
  const client = new HingeClient({
    session,
    fetch: async (url) => {
      switch (new URL(url.toString()).pathname) {
        case "/rec/v2":
          return feed("peer");
        case "/content/v2/public":
          return Response.json([
            {
              userId: "peer",
              content: {
                photos: [],
                answers: [
                  {
                    contentId: "answer",
                    position: 0,
                    questionId: "question",
                    response: "A fixture answer",
                    transcriptionMetadata: {},
                    type: "text",
                  },
                ],
              },
            },
          ]);
        case "/flag/textreview":
          return Response.json({ hcmRunId: "review", isHarmful: false, text: "Different text" });
        case "/rate/v2/initiate":
          ratings++;
          return Response.json({ limit: null });
        default:
          throw new Error("Unexpected fixture endpoint");
      }
    },
  });
  await client.read("getRecommendations", feedInput);
  await client.read("getPublicProfileContent", { body: { ids: ["peer"], viewToken: "view" } });
  await client.read("reviewMessageText", { body: { receiverId: "peer", text: "Reviewed text" } });
  const body = {
    subjectId: "peer",
    created: "2026-11-30T00:00:00Z",
    hasPairing: false,
    origin: "compatibles",
    rating: "note",
    ratingId: "rating",
    ratingToken: "ticket",
    sessionId: session.device.sessionId,
    hcmRunId: "review",
    content: {
      comment: "Reviewed text",
      prompt: { answer: "A fixture answer", contentId: "answer", question: "Question" },
    },
  };
  await expect(
    client.write("rateOrSkipUser", {
      confirm: true,
      body: { ...body, content: { ...body.content, comment: "Different text" } },
    }),
  ).rejects.toThrow("exact cleared note");
  await client.write("rateOrSkipUser", { confirm: true, body });
  expect(ratings).toBe(1);
});
