import {
  authenticated,
  input,
  jsonBody,
  jsonSuccess,
  type NativeRoutes,
  nullableString,
} from "./native-routes";

const emptySuccess = { description: "Native Android declaration returns Unit." };
const orbitKindConfig = {
  type: ["object", "null"],
  properties: {
    localSpot: {
      type: ["object", "null"],
      required: ["category"],
      properties: { category: { type: "string" } },
    },
  },
};
const orbitConfigItem = {
  type: "object",
  required: ["kind", "isUsed"],
  properties: {
    kind: { type: "string" },
    value: nullableString,
    isUsed: { type: "boolean" },
    config: orbitKindConfig,
  },
};
const orbitConfiguration = { type: "array", items: orbitConfigItem };

export const socialRoutes = {
  "/freshstart/eligible": {
    get: {
      operationId: "getFreshStartEligibility",
      summary: "Read the account's Fresh Start eligibility",
      security: authenticated,
      responses: {
        "2XX": jsonSuccess({
          type: "object",
          required: ["eligible"],
          properties: { eligible: { type: "boolean" } },
          additionalProperties: true,
        }),
      },
      "x-hinge-sdk": "read",
    },
  },
  "/profilestate/basics/missing": {
    get: {
      operationId: "getMissingProfileBasics",
      summary: "Read the account's missing profile basics",
      security: authenticated,
      responses: {
        "2XX": jsonSuccess({
          type: "object",
          required: ["soloFacePhoto"],
          properties: { soloFacePhoto: { type: "boolean" } },
          additionalProperties: true,
        }),
      },
      "x-hinge-sdk": "read",
    },
  },
  "/standouts/curateddiscover": {
    get: {
      operationId: "getCuratedDiscover",
      summary: "Read the current Curated Discover recommendations",
      security: authenticated,
      parameters: [{ in: "header", name: "If-None-Match", schema: { type: "string" } }],
      responses: {
        "2XX": jsonSuccess({
          type: "object",
          required: ["status"],
          properties: {
            status: { type: "string" },
            recs: {
              type: ["array", "null"],
              items: {
                type: "object",
                required: ["subjectId", "ratingToken"],
                properties: {
                  subjectId: { type: "string" },
                  ratingToken: { type: "string" },
                  content: { type: ["object", "null"], additionalProperties: true },
                },
                additionalProperties: true,
              },
            },
            expiration: { type: ["string", "null"] },
            viewToken: { type: ["string", "null"] },
          },
          additionalProperties: true,
        }),
        "304": { description: "Reuse the response validated by its ETag." },
      },
      "x-hinge-sdk": "read",
    },
  },
  "/orbit/configuration": {
    patch: {
      operationId: "updateOrbitConfiguration",
      summary: "Update Orbit configuration",
      description:
        "The update requires current Orbit feature state and explicit changes to the account's configuration.",
      security: authenticated,
      requestBody: jsonBody(
        input(
          {
            configuration: {
              type: "array",
              items: {
                type: "object",
                required: ["kind"],
                properties: {
                  ...orbitConfigItem.properties,
                  isUsed: { type: ["boolean", "null"] },
                },
                additionalProperties: false,
              },
            },
          },
          ["configuration"],
        ),
      ),
      responses: {
        "2XX": jsonSuccess({
          type: "object",
          required: ["configuration"],
          properties: { configuration: orbitConfiguration },
        }),
      },
      "x-hinge-sdk": "documented",
    },
  },
  "/endorsement/link": {
    post: {
      operationId: "generateEndorsementLink",
      summary: "Create an endorsement invitation link",
      description: "This operation issues a shareable link through the native Friends Take flow.",
      security: authenticated,
      requestBody: jsonBody(
        input(
          {
            guidance_type: { enum: ["lighthearted", "deeper", "choose", null] },
          },
          [],
        ),
      ),
      responses: {
        "2XX": jsonSuccess({
          type: "object",
          required: ["link"],
          properties: { link: { type: "string" } },
        }),
      },
      "x-hinge-sdk": "documented",
    },
  },
  "/freshstart": {
    post: {
      operationId: "activateFreshStart",
      summary: "Activate Fresh Start",
      description:
        "Activation changes the account's recommendation state and requires the native eligibility and confirmation flow.",
      security: authenticated,
      responses: { "2XX": emptySuccess },
      "x-hinge-sdk": "documented",
    },
  },
  "/message/v2/harmfulreview": {
    post: {
      operationId: "submitHarmfulMessageReview",
      summary: "Submit a review action for a flagged message",
      description:
        "The action requires the recipient's current native moderation prompt and the exact flagged message.",
      security: authenticated,
      requestBody: jsonBody(
        input(
          {
            messageSenderID: { type: "string" },
            messageID: { type: "string" },
            action: { type: "string" },
          },
          ["messageSenderID", "messageID", "action"],
        ),
      ),
      responses: {
        "2XX": jsonSuccess({
          type: "object",
          required: ["muted"],
          properties: {
            muted: { type: "boolean" },
            muteValidForDays: { type: ["integer", "null"] },
          },
        }),
      },
      "x-hinge-sdk": "documented",
    },
  },
  "/message/v2/harmfulreview/unmute": {
    post: {
      operationId: "unmuteHarmfulMessageReviews",
      summary: "Unmute harmful-message reviews",
      description:
        "This operation changes the account's moderation state and depends on the native mute flow.",
      security: authenticated,
      responses: { "2XX": emptySuccess },
      "x-hinge-sdk": "documented",
    },
  },
  "/message/voicenote/transcription": {
    post: {
      operationId: "getVoiceNoteTranscripts",
      summary: "Retrieve transcripts for selected voice notes",
      description:
        "The Android client gets transcripts for voice notes in the selected chat and joins each response to its known CDN ID. A callable workflow needs the same conversation and attachment binding.",
      security: authenticated,
      requestBody: jsonBody(
        input(
          {
            subjectID: { type: "string" },
            cdnIDs: { type: "array", items: { type: "string" } },
          },
          ["subjectID", "cdnIDs"],
        ),
      ),
      responses: {
        "2XX": jsonSuccess({
          type: "object",
          required: ["transcripts"],
          properties: {
            transcripts: {
              type: "array",
              items: {
                type: "object",
                required: ["cdnID"],
                properties: {
                  cdnID: { type: "string" },
                  transcript: nullableString,
                  languageCode: nullableString,
                  failureReason: nullableString,
                },
              },
            },
          },
        }),
      },
      "x-hinge-sdk": "documented",
    },
  },
  "/orbit/drop": {
    post: {
      operationId: "requestOrbitDrop",
      summary: "Request an Orbit drop",
      description:
        "This operation participates in the native Orbit drop and reveal workflow. The account's current drop eligibility and lifecycle require verification.",
      security: authenticated,
      responses: {
        "2XX": jsonSuccess({
          type: "object",
          required: ["status", "dropId", "expiresAt", "candidates", "configuration"],
          properties: {
            status: { type: "string" },
            dropId: { type: "string" },
            expiresAt: { type: "string" },
            viewToken: nullableString,
            revealedUserId: nullableString,
            candidates: {
              type: "array",
              items: {
                type: "object",
                required: ["userId", "ratingToken", "source"],
                properties: {
                  userId: { type: "string" },
                  ratingToken: { type: "string" },
                  source: { type: "object" },
                  content: { type: ["object", "null"] },
                },
              },
            },
            configuration: orbitConfiguration,
          },
        }),
      },
      "x-hinge-sdk": "documented",
    },
  },
  "/wemet/survey": {
    post: {
      operationId: "saveWeMetSurveyProgress",
      summary: "Save progress in the We Met survey",
      description:
        "The write targets a selected participant and requires the exact native survey card reached by the account.",
      security: authenticated,
      requestBody: jsonBody(
        input(
          {
            subjectId: { type: "string" },
            lastCardId: { type: "integer", minimum: -2147483648, maximum: 2147483647 },
          },
          ["subjectId", "lastCardId"],
        ),
      ),
      responses: { "2XX": emptySuccess },
      "x-hinge-sdk": "documented",
    },
  },
} satisfies NativeRoutes;
