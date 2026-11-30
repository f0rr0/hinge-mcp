import {
  boolean,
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

const identifier = { type: "string", pattern: "^[A-Za-z0-9_-]+$" };
const newAuth = object(
  {
    identityId: nullableString,
    token: nullableString,
    expires: { type: ["string", "null"], format: "date-time" },
    migratedUser: { type: ["boolean", "null"] },
    returningUser: { type: ["boolean", "null"] },
  },
  [],
);
const deviceLogin = { installId: string, deviceId: string };
const verificationLink = object({ verificationLink: string });
const scanResult = object({ responseBlob: string });
const faceScan = input({ consentID: integer, requestBlob: string });
const annotation = object({ text: string, action: object({ type: string, value: string }) });
const disclaimerItem = object(
  {
    type: string,
    content: string,
    id: nullableString,
    content_annotation: list(annotation),
    is_selected: boolean,
    description: {
      anyOf: [
        object({ content: string, content_annotation: list(annotation) }, ["content"]),
        { type: "null" },
      ],
    },
  },
  ["type", "content"],
);

export const accountRoutes = {
  "/auth/conflict": {
    post: nativeOperation("resolveAuthConflict", "Resolve a credential conflict", "documented", {
      description:
        "Native account conflict resolution requires the account choice and credential challenge from the active sign-in flow.",
      body: input({ selection: string, token: nullableString, googleIdToken: nullableString }, [
        "selection",
      ]),
      response: jsonSuccess(newAuth),
    }),
  },
  "/auth/device/validate": {
    post: nativeOperation(
      "validateDeviceAuthChallenge",
      "Validate a device sign-in challenge",
      "documented",
      {
        description:
          "Requires the unexpired case and verification code issued during a native device challenge. This can establish a signed-in session.",
        unauthenticated: true,
        body: input({ code: string, caseId: string, ...deviceLogin }),
        response: jsonSuccess(newAuth),
      },
    ),
  },
  "/auth/google": {
    delete: nativeOperation(
      "removeGoogleCredentials",
      "Remove a Google sign-in method",
      "documented",
      {
        description:
          "Removes an account recovery or sign-in method. The permitted remaining credentials and recovery workflow need separate verification.",
      },
    ),
    post: nativeOperation(
      "signInWithGoogle",
      "Authenticate with Google credentials",
      "documented",
      {
        description:
          "Requires a Google ID token obtained through the account holder's native sign-in flow and a compatible installation.",
        unauthenticated: true,
        body: input({ ...deviceLogin, googleIdToken: string }),
        response: jsonSuccess(newAuth),
      },
    ),
    put: nativeOperation("addGoogleCredentials", "Add a Google sign-in method", "documented", {
      description:
        "Changes the account's sign-in methods using a fresh Google ID token and the native credential-linking flow.",
      body: input({ googleIdToken: string }),
      response: jsonSuccess(object({ email: nullableString }, [])),
    }),
  },
  "/auth/logout": {
    get: nativeOperation("logoutAccount", "End the authenticated native session", "documented", {
      description:
        "This GET ends authenticated state. Native acknowledgment, local credential disposal and in-flight action handling require an explicit logout workflow.",
    }),
  },
  "/auth/lookup": {
    post: nativeOperation(
      "lookupGoogleAccount",
      "Look up an account during Google sign-in",
      "documented",
      {
        description:
          "Account existence lookup is scoped to the active platform authentication flow and requires the account holder's Google ID token.",
        unauthenticated: true,
        body: input({ googleIdToken: string, deviceId: string }),
        response: jsonSuccess(object({ exists: boolean })),
      },
    ),
  },
  "/auth/refresh": {
    get: nativeOperation("refreshAccountCredentials", "Refresh account credentials", "documented", {
      description:
        "This GET returns replacement credential state. Native failure handling and durable credential replacement must be implemented together.",
      response: jsonSuccess(newAuth),
    }),
  },
  "/auth/sms": {
    post: nativeOperation(
      "signInWithFirebaseSms",
      "Authenticate with a Firebase SMS credential",
      "documented",
      {
        description:
          "Requires the authorized Firebase phone verification flow and its issued token.",
        unauthenticated: true,
        body: input({ ...deviceLogin, token: string }),
        response: jsonSuccess(newAuth),
      },
    ),
    put: nativeOperation(
      "addFirebaseSmsCredentials",
      "Attach a Firebase phone sign-in method",
      "documented",
      {
        description:
          "Changes account phone credentials using a token issued by the native Firebase linking flow.",
        body: input({ token: string }),
      },
    ),
  },
  "/auth/sms/v2": {
    put: nativeOperation(
      "updateSmsV2Credentials",
      "Verify SMS credentials for a signed-in account",
      "documented",
      {
        description:
          "Requires the signed-in phone credential change flow and the matching issued code.",
        body: input({ ...deviceLogin, phoneNumber: string, otp: string }),
      },
    ),
  },
  "/codeval/device/resend": {
    post: nativeOperation(
      "resendDeviceVerificationCode",
      "Resend a device challenge code",
      "documented",
      {
        description:
          "Sends an external code for an active sign-in challenge. Case ownership and resend eligibility are part of the native challenge workflow.",
        unauthenticated: true,
        body: input({ caseId: string, deviceId: string }),
      },
    ),
  },
  "/codeval/email/resend": {
    post: nativeOperation(
      "resendAccountEmailCode",
      "Resend an account email verification code",
      "documented",
      {
        description:
          "Sends an external code for the account email. The prerequisite email-verification screen and resend eligibility are outside the retained traffic.",
      },
    ),
  },
  "/codeval/email/validate": {
    post: nativeOperation(
      "validateAccountEmailCode",
      "Validate an account email verification code",
      "documented",
      {
        description:
          "Changes account verification state using the code issued for the authenticated email verification flow.",
        body: input({ code: string }),
      },
    ),
  },
  "/consent/user/blocking": {
    post: nativeOperation(
      "submitBlockingConsents",
      "Record blocking consent choices",
      "documented",
      {
        description:
          "Requires the account holder to review and expressly accept the displayed policy version.",
        body: input({
          consents: list(input({ code: nullableString, version: nullableString }, [])),
        }),
      },
    ),
  },
  "/consent/user/message": {
    post: nativeOperation("submitMessageConsents", "Record message consent choices", "documented", {
      description:
        "Requires the consent item shown to the account holder and their affirmative choice.",
      body: input({ consents: list(input({ code: nullableString }, [])) }),
    }),
  },
  "/consent/user/update": {
    post: nativeOperation(
      "updateCookieConsentChoices",
      "Update cookie consent choices",
      "documented",
      {
        description:
          "Requires current policy categories and the account holder's explicit choices for changeable consents.",
        body: input({
          categories: list(
            input(
              { code: string, enabled: boolean, requires_input: boolean, default_value: boolean },
              ["code"],
            ),
          ),
          consents: list(
            input(
              { code: string, enabled: boolean, requires_input: boolean, category_code: string },
              ["code", "category_code"],
            ),
          ),
        }),
        response: jsonSuccess(
          object({
            data: object({
              categories: list({ type: "object" }),
              consents: list({ type: "object" }),
            }),
          }),
        ),
      },
    ),
  },
  "/identity": {
    delete: nativeOperation("deleteAccountIdentity", "Delete the account identity", "documented", {
      description:
        "Destructive identity endpoint. Its account confirmation and local credential cleanup workflow remain in the native client.",
    }),
  },
  "/idverification/link": {
    get: nativeOperation("getIdVerificationLink", "Get an ID verification link", "documented", {
      description:
        "Returns a sensitive link for the account holder's native identity verification flow.",
      response: jsonSuccess(verificationLink),
    }),
    post: nativeOperation(
      "requestIdVerificationLink",
      "Request an ID verification link",
      "documented",
      {
        description:
          "Requires the active native ID-verification entry point. The returned link is sensitive.",
        body: input({ entrypoint: { type: "string", enum: ["DOB", "SOR"] } }),
        response: jsonSuccess(verificationLink),
      },
    ),
  },
  "/idverification/status": {
    get: nativeOperation(
      "getIdVerificationStatus",
      "Read ID verification status in the native appeal flow",
      "documented",
      {
        description:
          "The Android ban-notice screen checks this after its ID-verification web step returns. The separate pending-verifications endpoint lists account requests.",
        response: jsonSuccess(object({ status: string })),
      },
    ),
  },
  "/idverification/v2": {
    post: nativeOperation(
      "submitIdVerificationSession",
      "Submit an ID verification session",
      "documented",
      {
        description:
          "The consent identifier and opaque request blob are issued for an authentic native identity verification session.",
        body: input({ consentID: string, requestBlob: string }),
        response: jsonSuccess(scanResult),
      },
    ),
  },
  "/notification/v1/settings/chat": {
    post: nativeOperation(
      "setChatNotificationSettings",
      "Set notifications for one active match",
      "write",
      {
        description:
          "Read the exact active connection within one minute. Supply its subject ID as senderId. The write consumes that observation.",
        body: input({ senderId: identifier, enabled: boolean }),
      },
    ),
  },
  "/notifications/v1/interaction": {
    post: nativeOperation(
      "recordTemplatedNotificationInteraction",
      "Record a native notification interaction",
      "documented",
      {
        description:
          "Requires an authentic emitted notification and interaction event from native instrumentation.",
        body: input({
          notificationID: string,
          clientEventTs: string,
          interactionEvent: { type: "object", additionalProperties: true },
        }),
      },
    ),
  },
  "/selfieverification/consent": {
    post: nativeOperation(
      "submitSelfieVerificationConsent",
      "Record consent for a selfie verification flow",
      "documented",
      {
        description:
          "Requires the actual native biometrics disclosure and affirmative choices for that version and verification source.",
        body: input(
          {
            source: string,
            granted_consents: { anyOf: [list(string), { type: "null" }] },
            disclaimer_version: nullableString,
          },
          ["source"],
        ),
        response: jsonSuccess(object({ id: integer, expiresAt: string })),
      },
    ),
  },
  "/selfieverification/consent/disclaimer": {
    get: nativeOperation(
      "getSelfieVerificationDisclaimer",
      "Read the selfie verification disclosure",
      "read",
      {
        description:
          "Returns the native disclosure content. The Android decoder defaults omitted content and footer lists to empty.",
        response: jsonSuccess(
          object(
            {
              disclaimer_version: nullableString,
              content: list(disclaimerItem),
              footer: list(disclaimerItem),
            },
            [],
          ),
        ),
      },
    ),
  },
  "/selfieverification/facetec/devicekey": {
    get: nativeOperation("getFaceTecDeviceKey", "Get the FaceTec SDK device key", "documented", {
      description: "Requires the native FaceTec initialization and device-verification workflow.",
      response: jsonSuccess(object({ deviceKeyId: string })),
    }),
  },
  "/selfieverification/v2/liveness-check": {
    post: nativeOperation(
      "submitSelfieLivenessCheck",
      "Submit a native liveness check",
      "documented",
      {
        description:
          "Requires the native liveness SDK's authentically generated scan request and the matching biometrics consent.",
        body: faceScan,
        response: jsonSuccess(scanResult),
      },
    ),
  },
  "/selfieverification/v2/submit": {
    post: nativeOperation(
      "submitSelfieVerificationScan",
      "Submit a native selfie verification scan",
      "documented",
      {
        description:
          "Requires the native verification SDK's authentically generated scan request and the matching biometrics consent.",
        body: faceScan,
        response: jsonSuccess(scanResult),
      },
    ),
  },
  "/verificationstate/consent": {
    post: nativeOperation(
      "submitVerificationConsent",
      "Record consent to a requested verification",
      "documented",
      {
        description:
          "Requires the verification type presented by the native workflow and the user's affirmative consent.",
        body: input({ type: string }),
        response: jsonSuccess(object({ id: string })),
      },
    ),
  },
  "/verificationstate/pending": {
    get: nativeOperation(
      "getPendingVerifications",
      "Read pending verifications for the signed-in account",
      "read",
      {
        description:
          "Returns pending requests with their opaque request ID, verification type, and reason. Authenticated read only.",
        response: jsonSuccess(
          object({
            pending: list(object({ requestId: string, type: string, reason: string })),
          }),
        ),
      },
    ),
  },
} satisfies NativeRoutes;
