import {
  boolean as bool,
  input,
  integer,
  jsonSuccess,
  list,
  type NativeRoutes,
  nativeOperation,
  nullableString,
  object,
  text as string,
} from "./native-routes";

const text = { type: "string", minLength: 1, pattern: "\\S" };
const subjectId = { type: "string", pattern: "^[A-Za-z0-9_-]+$" };
const time = { type: "string", format: "date-time" };
const strings = list(string);
const threeOptions = { ...list(text), minItems: 3, maxItems: 3 };
const subject = input({ subjectId }, ["subjectId"]);
const unknownContent = { description: "Complete response contract is unresolved." };
const savedContent = jsonSuccess(
  object({ contentId: string }, ["contentId"], true),
  "Content identifier returned by the native adapter.",
);

const filterTokens = jsonSuccess(
  object({ tokens: strings }, ["tokens"], true),
  "Current hidden words after the requested change.",
);
const hiddenWord = input({ token: text }, ["token"]);
const traitCategory = object(
  { user_defined: strings, inferred: strings },
  ["user_defined", "inferred"],
  true,
);
const traitOptions = input({ value: bool }, ["value"]);
const traitChanges = input({ user_defined_traits: strings, new_deleted_traits: strings }, [
  "user_defined_traits",
  "new_deleted_traits",
]);
const clipPoint = input({ x: { type: "number" }, y: { type: "number" } }, ["x", "y"]);

export const contentRoutes = {
  "/connection/lanenudge/view": {
    post: nativeOperation(
      "recordLaneNudgeView",
      "Record a native lane nudge impression",
      "documented",
      { body: subject, description: "The native caller records an actual displayed nudge." },
    ),
  },
  "/connection/phonenumber": {
    patch: nativeOperation(
      "recordPhoneNumberExchange",
      "Record a phone number exchange",
      "documented",
      {
        body: input({ subjectId, exchanged: time }, ["subjectId", "exchanged"]),
        description:
          "The native caller supplies the selected match and the actual exchange event time.",
      },
    ),
  },
  "/connection/unhide": {
    put: nativeOperation("unhideConnection", "Unhide one selected connection", "write", {
      body: subject,
      description:
        "Read the exact active connection within one minute. Its native isHidden flag must be true. The write consumes that observation.",
    }),
  },
  "/connection/unmatchreporting/remove": {
    post: nativeOperation(
      "removePastMatchFromReporting",
      "Remove a past match from the reporting list",
      "documented",
      {
        body: subject,
        description: "This changes the availability of a past match for reporting.",
      },
    ),
  },
  "/content/v1/answer/evaluate": {
    post: nativeOperation("evaluateAnswer", "Request feedback on one draft answer", "read", {
      response: jsonSuccess(
        object(
          { detail: nullableString, evaluation: nullableString, feedbackToken: nullableString },
          [],
          true,
        ),
        "Native draft evaluation result.",
      ),
      body: input({ promptId: text, answer: text }, ["promptId", "answer"]),
      description:
        "Send a selected catalog prompt and the draft being evaluated. Saving an answer is a separate action.",
    }),
  },
  "/content/v1/answers": {
    put: nativeOperation("updateAnswers", "Save the native profile answer list", "write", {
      response: jsonSuccess({}, "Read the current profile after saving to verify the change."),
      body: list(
        input(
          {
            position: integer,
            questionId: string,
            textAnswer: input({ response: string }, ["response"]),
            voiceAnswer: input({ cdnId: string, cdnUrl: string, waveform: string }, [
              "cdnId",
              "cdnUrl",
              "waveform",
            ]),
          },
          ["position", "questionId"],
        ),
      ),
      description:
        "Submit the complete answer list. Keep every unchanged answer and its original position.",
    }),
  },
  "/content/v1/date_idea": {
    post: nativeOperation(
      "saveDateIdeas",
      "Save three date ideas to the current profile",
      "write",
      {
        response: savedContent,
        body: input({ options: threeOptions, timeOptions: strings, noTimeOption: bool }, [
          "options",
        ]),
      },
    ),
  },
  "/content/v1/endorsements": {
    put: nativeOperation(
      "updateActiveEndorsements",
      "Set which endorsements are active",
      "documented",
      {
        body: input({ endorsement_ids: strings }, ["endorsement_ids"]),
        description:
          "The native uploader selects current owned endorsements. Changes can remove existing visible endorsements.",
      },
    ),
  },
  "/content/v1/ephemeral_answer": {
    post: nativeOperation(
      "createEphemeralAnswer",
      "Save an ephemeral prompt answer",
      "documented",
      {
        response: jsonSuccess(
          object({ contentId: nullableString, created: time, expiresAt: time }, [], true),
          "Returns the assigned content ID, creation time, and expiration time.",
        ),
        body: input(
          {
            promptId: text,
            answerText: text,
            backgroundId: integer,
            cdnId: string,
            photoUrl: string,
            width: integer,
            height: integer,
          },
          ["promptId", "answerText"],
        ),
        description:
          "The source and validity of background and media selections need the native composer flow.",
      },
    ),
  },
  "/content/v1/prompt_poll": {
    post: nativeOperation("createPromptPoll", "Save one prompt poll with three answers", "write", {
      response: savedContent,
      body: input({ questionId: text, options: threeOptions }, ["questionId", "options"]),
    }),
  },
  "/content/v1/settings": {
    patch: nativeOperation(
      "updateContentSettings",
      "Update selected profile content settings",
      "write",
      {
        body: {
          ...input(
            {
              isSmartPhotoOptIn: bool,
              isConvoStartersOptIn: bool,
              isDynamicContentOrderOptIn: bool,
            },
            [],
          ),
          minProperties: 1,
        },
      },
    ),
  },
  "/content/v1/video_prompt": {
    post: nativeOperation(
      "createVideoPrompt",
      "Associate an uploaded video with a profile prompt",
      "documented",
      {
        response: savedContent,
        body: input(
          {
            cdnId: string,
            videoUrl: string,
            questionId: string,
            source: string,
            boundingBox: input({ bottomRight: clipPoint, topLeft: clipPoint }, [
              "bottomRight",
              "topLeft",
            ]),
            thumbnailUrl: string,
            lengthSeconds: integer,
          },
          [
            "cdnId",
            "videoUrl",
            "questionId",
            "source",
            "boundingBox",
            "thumbnailUrl",
            "lengthSeconds",
          ],
        ),
        description: "Requires a video and thumbnail from the native upload flow.",
      },
    ),
  },
  "/dlp/user": {
    patch: nativeOperation("updateDlpUser", "Update the DLP account email", "documented", {
      response: unknownContent,
      body: input({ email: string }, ["email"]),
      description:
        "This modifies account contact information and its response model is erased in the Android declaration.",
    }),
  },
  "/flag/hiddenword/add": {
    post: nativeOperation(
      "addHiddenWord",
      "Add one word or phrase to the account filter",
      "write",
      { response: filterTokens, body: hiddenWord },
    ),
  },
  "/flag/hiddenword/remove": {
    post: nativeOperation(
      "removeHiddenWord",
      "Remove one word or phrase from the account filter",
      "write",
      { response: filterTokens, body: hiddenWord },
    ),
  },
  "/flag/settings": {
    patch: nativeOperation(
      "updateHarmfulCommentFilter",
      "Set the harmful comment auto filter",
      "write",
      { body: input({ harmfulCommentAutoFilterOptIn: bool }, ["harmfulCommentAutoFilterOptIn"]) },
    ),
  },
  "/flag/textreview/endchat": {
    post: nativeOperation(
      "reviewEndChatText",
      "Request native text review in the end chat flow",
      "documented",
      {
        response: jsonSuccess(
          object({ hcmRunId: string, isHarmful: bool }, ["hcmRunId", "isHarmful"], true),
          "Text review result.",
        ),
        body: input({ receiverId: subjectId, text }, ["receiverId", "text"]),
        description:
          "The corresponding native end-chat moderation flow and selected recipient need independent verification.",
      },
    ),
  },
  "/like/v2/hidden/feedback": {
    post: nativeOperation(
      "recordHiddenLikeFeedback",
      "Record feedback on a hidden Like",
      "documented",
      {
        body: input({ senderId: subjectId, correct: bool }, ["senderId", "correct"]),
        description:
          "The native caller binds the feedback to the affected hidden Like and the displayed moderation decision.",
      },
    ),
  },
  "/user/export": {
    get: nativeOperation(
      "downloadUserExport",
      "Download an existing account export",
      "documented",
      {
        response: unknownContent,
        description:
          "The Android declaration returns a raw body. The download and sensitive file handling flow need separate support.",
      },
    ),
    post: nativeOperation("requestUserExport", "Request a new account export", "documented", {
      response: jsonSuccess(
        object({ status: string, deliverySignedUrl: nullableString }, ["status"], true),
        "Export status and optional delivery URL.",
      ),
      body: input({ type: string }, ["type"]),
      description:
        "This starts processing account data. Exact wire category values and eligibility need verification.",
    }),
  },
  "/user/pause": {
    post: nativeOperation(
      "updateTimedPause",
      "Change the timed account pause state",
      "documented",
      {
        body: input({ isPaused: bool, pausedHours: integer }, ["isPaused"]),
        description:
          "Duration selection and its relationship to the profile pause control need verification.",
      },
    ),
  },
  "/user/v2/curateddiscover/feedback": {
    post: nativeOperation(
      "recordCuratedDiscoverFeedback",
      "Record feedback on one Curated Discover impression",
      "documented",
      {
        body: input({ ratingToken: string, isYourType: bool, subjectId }, [
          "ratingToken",
          "isYourType",
          "subjectId",
        ]),
        description: "The native caller uses the current recommendation context.",
      },
    ),
  },
  "/user/v2/curateddiscover/feedback/batch": {
    post: nativeOperation(
      "recordCuratedDiscoverBatchFeedback",
      "Record native feedback on a selected Curated Discover profile",
      "documented",
      {
        body: input(
          {
            viewToken: string,
            subjectId,
            isYourType: bool,
            wrongTraits: strings,
            reasonCodes: list(integer),
            freeText: string,
          },
          ["viewToken", "subjectId", "isYourType"],
        ),
        description:
          "The native caller uses the current exposure context and selected feedback options.",
      },
    ),
  },
  "/user/v2/profile/email": {
    put: nativeOperation("updateProfileEmail", "Update account email", "documented", {
      response: jsonSuccess(
        object({ emailVerified: bool }, ["emailVerified"], true),
        "Email verification state.",
      ),
      body: input({ email: string }, ["email"]),
      description: "The account email change and verification lifecycle need separate handling.",
    }),
  },
  "/user/v2/usertraits": {
    get: nativeOperation(
      "getUserTraits",
      "Read the current account's identity and preference traits",
      "read",
      {
        response: jsonSuccess(
          object(
            { identity: traitCategory, preference: traitCategory },
            ["identity", "preference"],
            true,
          ),
          "Current identity and preference traits.",
        ),
      },
    ),
  },
  "/user/v2/usertraits/identity": {
    put: nativeOperation("updateIdentityTraits", "Update identity traits", "documented", {
      body: traitChanges,
      description:
        "The native caller binds changes to the current trait state and the trait selection workflow.",
    }),
  },
  "/user/v2/usertraits/identity_preference_opt_out": {
    get: nativeOperation(
      "getTraitPreferenceOptOut",
      "Read the identity-preference opt-out setting",
      "read",
      {
        response: jsonSuccess(object({ value: bool }, ["value"], true), "Current opt-out setting."),
      },
    ),
    post: nativeOperation(
      "updateTraitPreferenceOptOut",
      "Set the identity-preference opt-out setting",
      "documented",
      {
        body: traitOptions,
        description:
          "Android confirms the request body. The iOS serializer and update lifecycle remain unverified.",
      },
    ),
  },
  "/user/v2/usertraits/preference": {
    put: nativeOperation("updatePreferenceTraits", "Update preference traits", "documented", {
      body: traitChanges,
      description:
        "The native caller binds changes to the current trait state and the trait selection workflow.",
    }),
  },
  "/user/v3/chat_insights_opt_out": {
    post: nativeOperation(
      "updateChatInsightsOptOut",
      "Set the chat insights opt-out setting",
      "documented",
      {
        body: input({ opt_out: bool }, ["opt_out"]),
        description:
          "Android confirms the write body. The retained iOS reads include a locked state and the write serializer remains unverified.",
      },
    ),
  },
} satisfies NativeRoutes;
