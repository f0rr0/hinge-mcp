import { newSession } from "../src/session";

export const session = {
  ...newSession({
    deviceId: "test-device",
    installId: "test-install",
    sessionId: "test-session",
    appVersion: "10.12.0",
    buildNumber: "1",
    osVersion: "26.0",
    model: "iPhone",
    modelCode: "iPhone15,2",
    region: "US",
    language: "en-US",
    userAgent: "Hinge offline fixture",
  }),
  installed: true,
  auth: {
    identityId: "fixture_self",
    token: "fixture-token",
    expires: "2099-01-01T00:00:00Z",
  },
};

export const feedInput = {
  body: {
    playerId: session.auth.identityId,
    filterCircleMembers: false,
    activeToday: false,
    newHere: false,
  },
};

export function feed(subjectId: string, ratingToken = "ticket") {
  return Response.json({
    activePills: [],
    cacheControl: null,
    feeds: [
      {
        id: 1,
        origin: "compatibles",
        permission: "feeds_standard",
        preview: { subjects: [], permission: "feeds_standard" },
        viewToken: "view",
        subjects: [{ subjectId, ratingToken, recId: "rec", pairing: null, enhancements: null }],
      },
    ],
  });
}

export function connection(subjectId: string, { hidden = true, ended = false } = {}) {
  return Response.json({
    subjectId,
    initiatorId: session.auth.identityId,
    chatEnded: ended,
    chatEndedByMe: false,
    initiatedWith: "standard",
    isHidden: hidden,
    originatedFromPriorityLike: false,
    receivedTime: "",
    sentContent: [],
    sentTime: "",
    showLaneButtons: false,
    showLaneNudge: false,
    source: "connection",
    viewToken: "view",
  });
}
