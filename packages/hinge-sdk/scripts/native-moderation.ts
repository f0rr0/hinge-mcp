import {
  input,
  jsonSuccess,
  list,
  type NativeRoutes,
  nativeOperation,
  nullableString,
  object,
  text,
} from "./native-routes";

const identifier = { ...text, minLength: 1 };
const nativeReview = "Requires the native moderation review and eligibility check.";

export const moderationRoutes = {
  "/appeal": {
    get: nativeOperation(
      "getAppealStatus",
      "Read the current appeal in the native ban flow",
      "documented",
      {
        description:
          "The Android ban-notice screen loads the current appeal before fetching its notice copy.",
        response: jsonSuccess(
          object(
            {
              userId: identifier,
              reason: nullableString,
              decision: nullableString,
              status: nullableString,
            },
            ["userId"],
          ),
        ),
      },
    ),
    post: nativeOperation("submitAccountAppeal", "Submit an account appeal", "documented", {
      description: nativeReview,
      body: input({ reason: text }),
    }),
  },
  "/appeal/removedcontent": {
    post: nativeOperation("appealRemovedContent", "Appeal one content removal", "documented", {
      description: nativeReview,
      body: input({ contentId: identifier, reason: text }),
    }),
  },
  "/statement/copy": {
    get: nativeOperation("getAppealNoticeCopy", "Read the native ban-notice copy", "documented", {
      description:
        "The Android ban-notice screen loads this after the current appeal and account email checks, then reuses the copy. The iOS client labels HTTP 433 repeatRequestForbidden and excludes it from its retry path.",
      response: jsonSuccess(object({ pages: object({ banGate: text }) })),
    }),
  },
  "/statement/removedcontent/acknowledge": {
    post: nativeOperation(
      "acknowledgeRemovedContent",
      "Acknowledge the current removed-content notice",
      "documented",
      {
        description: nativeReview,
      },
    ),
  },
  "/statement/removedcontent/acknowledge/batch": {
    post: nativeOperation(
      "acknowledgeRemovedContentBatch",
      "Acknowledge selected removed-content notices",
      "documented",
      {
        description: nativeReview,
        body: input({ contentIds: list(identifier) }),
      },
    ),
  },
} satisfies NativeRoutes;
