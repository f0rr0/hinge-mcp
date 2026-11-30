export interface paths {
    readonly "/appeal": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Read the current appeal in the native ban flow
         * @description The Android ban-notice screen loads the current appeal before fetching its notice copy. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly get: operations["getAppealStatus"];
        readonly put?: never;
        /**
         * Submit an account appeal
         * @description Requires the native moderation review and eligibility check. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["submitAccountAppeal"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/appeal/removedcontent": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Appeal one content removal
         * @description Requires the native moderation review and eligibility check. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["appealRemovedContent"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/attestation/v1/challenge": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /attestation/v1/challenge
         * @description Requires a native App Attest key and device-generated proof.
         */
        readonly post: operations["postAttestationV1Challenge"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/attestation/v1/ios/assert": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /attestation/v1/ios/assert
         * @description Requires a native App Attest key and device-generated proof.
         */
        readonly post: operations["postAttestationV1IosAssert"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/attestation/v1/ios/attest": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /attestation/v1/ios/attest
         * @description Requires a native App Attest key and device-generated proof.
         */
        readonly post: operations["postAttestationV1IosAttest"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/auth/conflict": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Resolve a credential conflict
         * @description Native account conflict resolution requires the account choice and credential challenge from the active sign-in flow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["resolveAuthConflict"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/auth/device/validate": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Validate a device sign-in challenge
         * @description Requires the unexpired case and verification code issued during a native device challenge. This can establish a signed-in session. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["validateDeviceAuthChallenge"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/auth/google": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        /**
         * Add a Google sign-in method
         * @description Changes the account's sign-in methods using a fresh Google ID token and the native credential-linking flow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly put: operations["addGoogleCredentials"];
        /**
         * Authenticate with Google credentials
         * @description Requires a Google ID token obtained through the account holder's native sign-in flow and a compatible installation. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["signInWithGoogle"];
        /**
         * Remove a Google sign-in method
         * @description Removes an account recovery or sign-in method. The permitted remaining credentials and recovery workflow need separate verification. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly delete: operations["removeGoogleCredentials"];
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/auth/logout": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * End the authenticated native session
         * @description This GET ends authenticated state. Native acknowledgment, local credential disposal and in-flight action handling require an explicit logout workflow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly get: operations["logoutAccount"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/auth/lookup": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Look up an account during Google sign-in
         * @description Account existence lookup is scoped to the active platform authentication flow and requires the account holder's Google ID token. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["lookupGoogleAccount"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/auth/refresh": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Refresh account credentials
         * @description This GET returns replacement credential state. Native failure handling and durable credential replacement must be implemented together. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly get: operations["refreshAccountCredentials"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/auth/settings": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /auth/settings */
        readonly get: operations["getAuthSettings"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/auth/sms": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        /**
         * Attach a Firebase phone sign-in method
         * @description Changes account phone credentials using a token issued by the native Firebase linking flow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly put: operations["addFirebaseSmsCredentials"];
        /**
         * Authenticate with a Firebase SMS credential
         * @description Requires the authorized Firebase phone verification flow and its issued token. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["signInWithFirebaseSms"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/auth/sms/v2": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        /**
         * Verify SMS credentials for a signed-in account
         * @description Requires the signed-in phone credential change flow and the matching issued code. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly put: operations["updateSmsV2Credentials"];
        /**
         * POST /auth/sms/v2
         * @description Use the same signed-out client, phone, and configured device and installation IDs from SMS initiation. Submit the received code after registration.
         */
        readonly post: operations["submitSmsOtp"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/auth/sms/v2/initiate": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /auth/sms/v2/initiate
         * @description Sends an SMS. Read login config for SMS v2 availability and use the configured device ID on a signed-out client.
         */
        readonly post: operations["initiateSmsLogin"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/authz/permissions": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /authz/permissions */
        readonly get: operations["getPermissions"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/boost": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /boost */
        readonly get: operations["getBoost"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/boost/bystart": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /boost/bystart */
        readonly get: operations["getBoostBystart"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/bpyk": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /bpyk */
        readonly get: operations["getBpyk"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/cdn/token": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /cdn/token
         * @description Issue an expiring upload grant for the selected photo’s hash and tags. Upload and gallery save are separate operations.
         */
        readonly post: operations["authorizePhotoUpload"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/cdn/v1/token/connection-asset-url": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Authorize playback of one known secure voice recording
         * @description Use the exact peer and CDN IDs from the received voice asset. Play the expiring URL as returned through the native CDN.
         */
        readonly post: operations["authorizeVoiceNotePlayback"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/chat.v1.ChatService/CreateConversation": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /chat.v1.ChatService/CreateConversation
         * @description Requires confirmation and an exact active match. The SDK checks up to ten conversation pages and returns an existing active conversation when found.
         */
        readonly post: operations["chatCreateConversation"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/chat.v1.ChatService/ListConversations": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /chat.v1.ChatService/ListConversations
         * @description Reads one page, up to 20 conversations. Pass the opaque next cursor for another page.
         */
        readonly post: operations["chatListConversations"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/chat.v1.ChatService/ListMessages": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /chat.v1.ChatService/ListMessages
         * @description Use the exact conversation and peer IDs. The SDK reads a single page, up to 40 messages, without marking it read.
         */
        readonly post: operations["chatListMessages"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/chat.v1.ChatService/SendMessage": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /chat.v1.ChatService/SendMessage
         * @description Text, read receipts, emoji and typing require confirmation, fresh active conversation and head checks, and a foreground acknowledgment. Quotes and reactions target displayed messages. Text requires a stable deduplication ID. Typing composition is capped at 20 seconds. Acknowledgment records service acceptance.
         */
        readonly post: operations["chatSendMessage"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/chat.v1.ChatService/Subscribe": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /chat.v1.ChatService/Subscribe
         * @description One passive subscription per client. An abort signal is required and the call is capped at six minutes.
         */
        readonly post: operations["chatSubscribe"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/clienttelemetryauth/token": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /clienttelemetryauth/token
         * @description Requires authentic events from native instrumentation.
         */
        readonly post: operations["postClienttelemetryauthToken"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/codeval/device/resend": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Resend a device challenge code
         * @description Sends an external code for an active sign-in challenge. Case ownership and resend eligibility are part of the native challenge workflow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["resendDeviceVerificationCode"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/codeval/email/resend": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Resend an account email verification code
         * @description Sends an external code for the account email. The prerequisite email-verification screen and resend eligibility are outside the retained traffic. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["resendAccountEmailCode"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/codeval/email/validate": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Validate an account email verification code
         * @description Changes account verification state using the code issued for the authenticated email verification flow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["validateAccountEmailCode"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/config/safetyarticles": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /config/safetyarticles */
        readonly get: operations["getConfigSafetyarticles"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/config/v3": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /config/v3 */
        readonly get: operations["getConfigV3"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/config/v3/preferences": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /config/v3/preferences */
        readonly get: operations["getConfigV3Preferences"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/connection/hide": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        /**
         * PUT /connection/hide
         * @description Hide one explicitly selected connection using its native subject ID.
         */
        readonly put: operations["putConnectionHide"];
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/connection/lanenudge/view": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Record a native lane nudge impression
         * @description The native caller records an actual displayed nudge. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["recordLaneNudgeView"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/connection/phonenumber": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        /**
         * Record a phone number exchange
         * @description The native caller supplies the selected match and the actual exchange event time. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly patch: operations["recordPhoneNumberExchange"];
        readonly trace?: never;
    };
    readonly "/connection/subject/{subjectId}": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /connection/subject/{subjectId} */
        readonly get: operations["getConnectionDetail"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/connection/unhide": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        /**
         * Unhide one selected connection
         * @description Read the exact active connection within one minute. Its native isHidden flag must be true. The write consumes that observation. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly put: operations["unhideConnection"];
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/connection/unmatchreporting/remove": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Remove a past match from the reporting list
         * @description This changes the availability of a past match for reporting. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["removePastMatchFromReporting"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/connection/v2": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /connection/v2 */
        readonly get: operations["listConnections"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/consent/user/blocking": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /consent/user/blocking */
        readonly get: operations["getConsentUserBlocking"];
        readonly put?: never;
        /**
         * Record blocking consent choices
         * @description Requires the account holder to review and expressly accept the displayed policy version. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["submitBlockingConsents"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/consent/user/get": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /** POST /consent/user/get */
        readonly post: operations["postConsentUserGet"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/consent/user/message": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /consent/user/message */
        readonly get: operations["getConsentUserMessage"];
        readonly put?: never;
        /**
         * Record message consent choices
         * @description Requires the consent item shown to the account holder and their affirmative choice. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["submitMessageConsents"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/consent/user/update": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Update cookie consent choices
         * @description Requires current policy categories and the account holder's explicit choices for changeable consents. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["updateCookieConsentChoices"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/content/v1/answer/evaluate": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Request feedback on one draft answer
         * @description Send a selected catalog prompt and the draft being evaluated. Saving an answer is a separate action. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["evaluateAnswer"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/content/v1/answers": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        /**
         * Save the native profile answer list
         * @description Android builds this list from the complete selected local answer state. The effect of omitting existing answers is unresolved. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly put: operations["updateAnswers"];
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/content/v1/date_idea": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Save three date ideas to the current profile
         * @description Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["saveDateIdeas"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/content/v1/endorsements": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        /**
         * Set which endorsements are active
         * @description The native uploader selects current owned endorsements. Changes can remove existing visible endorsements. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly put: operations["updateActiveEndorsements"];
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/content/v1/ephemeral_answer": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Save an ephemeral prompt answer
         * @description The source and validity of background and media selections need the native composer flow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["createEphemeralAnswer"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/content/v1/photos": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        /**
         * PUT /content/v1/photos
         * @description Replaces the gallery. Send all one to six photos to retain in their desired order. The account config determines required slots.
         */
        readonly put: operations["putContentV1Photos"];
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/content/v1/prompt_poll": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Save one prompt poll with three answers
         * @description Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["createPromptPoll"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/content/v1/settings": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /content/v1/settings */
        readonly get: operations["getContentSettings"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        /**
         * Update selected profile content settings
         * @description Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly patch: operations["updateContentSettings"];
        readonly trace?: never;
    };
    readonly "/content/v1/video_prompt": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Associate an uploaded video with a profile prompt
         * @description Requires a video and thumbnail from the native upload flow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["createVideoPrompt"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/content/v2": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /content/v2 */
        readonly get: operations["getSelfContent"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/content/v2/public": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /content/v2/public
         * @description Send up to 21 distinct IDs and the view token from the corresponding native listing.
         */
        readonly post: operations["getPublicProfileContent"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/dlp/user": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        /**
         * Update the DLP account email
         * @description This modifies account contact information and its response model is erased in the Android declaration. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly patch: operations["updateDlpUser"];
        readonly trace?: never;
    };
    readonly "/endorsement/link": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Create an endorsement invitation link
         * @description This operation issues a shareable link through the native Friends Take flow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["generateEndorsementLink"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/flag/config": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /flag/config */
        readonly get: operations["getFlagConfig"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/flag/hiddenword": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /flag/hiddenword */
        readonly get: operations["getFlagHiddenword"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/flag/hiddenword/add": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Add one word or phrase to the account filter
         * @description Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["addHiddenWord"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/flag/hiddenword/remove": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Remove one word or phrase from the account filter
         * @description Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["removeHiddenWord"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/flag/settings": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /flag/settings */
        readonly get: operations["getFlagSettings"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        /**
         * Set the harmful comment auto filter
         * @description Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly patch: operations["updateHarmfulCommentFilter"];
        readonly trace?: never;
    };
    readonly "/flag/textreview": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /flag/textreview
         * @description Submit only the exact text and recipient intended for the action. A cleared review is required for a Like note.
         */
        readonly post: operations["reviewMessageText"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/flag/textreview/endchat": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Request native text review in the end chat flow
         * @description The corresponding native end-chat moderation flow and selected recipient need independent verification. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["reviewEndChatText"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/flow": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /** POST /flow */
        readonly post: operations["postFlow"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/flow/basics": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /** POST /flow/basics */
        readonly post: operations["postFlowBasics"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/freshstart": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Activate Fresh Start
         * @description Activation changes the account's recommendation state and requires the native eligibility and confirmation flow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["activateFreshStart"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/freshstart/eligible": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Read the account's Fresh Start eligibility
         * @description HTTP 200 response validated live on December 1, 2026.
         */
        readonly get: operations["getFreshStartEligibility"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/grpc.health.v1.Health/Watch": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /grpc.health.v1.Health/Watch
         * @description One passive watch per chat or presence service. An abort signal is required and the call is capped at 30 seconds.
         */
        readonly post: operations["chatWatch"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/identity": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        readonly post?: never;
        /**
         * Delete the account identity
         * @description Destructive identity endpoint. Its account confirmation and local credential cleanup workflow remain in the native client. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly delete: operations["deleteAccountIdentity"];
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/identity/install": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /identity/install
         * @description Register the configured installation once on a new, signed-out client before submitting the SMS code.
         */
        readonly post: operations["registerDeviceInstall"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/idverification/link": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Get an ID verification link
         * @description Returns a sensitive link for the account holder's native identity verification flow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly get: operations["getIdVerificationLink"];
        readonly put?: never;
        /**
         * Request an ID verification link
         * @description Requires the active native ID-verification entry point. The returned link is sensitive. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["requestIdVerificationLink"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/idverification/status": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Read ID verification status in the native appeal flow
         * @description The Android ban-notice screen checks this after its ID-verification web step returns. The separate pending-verifications endpoint lists account requests. Live check on December 1, 2026 returned HTTP 500. The success schema is artifact-derived.
         */
        readonly get: operations["getIdVerificationStatus"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/idverification/v2": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Submit an ID verification session
         * @description The consent identifier and opaque request blob are issued for an authentic native identity verification session. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["submitIdVerificationSession"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/image/{asset}": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * GET /image/{asset}
         * @description Use the exact native CDN URL. Media GETs carry no account credentials or redirects. The SDK accepts one byte range.
         */
        readonly get: operations["getImageAsset"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/inappnotifications/v1/view": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /inappnotifications/v1/view
         * @description Record an actual notification view with its native context and view time.
         */
        readonly post: operations["postInappnotificationsV1View"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/inappnotifications/v1/views": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /inappnotifications/v1/views */
        readonly get: operations["getInappnotificationsV1Views"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/like/subject/{subjectId}": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /like/subject/{subjectId} */
        readonly get: operations["getLikeSubject"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/like/v2": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /like/v2 */
        readonly get: operations["listLikes"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/like/v2/hidden/feedback": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Record feedback on a hidden Like
         * @description The native caller binds the feedback to the affected hidden Like and the displayed moderation decision. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["recordHiddenLikeFeedback"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/likelimit": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /likelimit */
        readonly get: operations["getLikeLimit"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/likelimit/consume": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /likelimit/consume
         * @description Pass the last acknowledged skip’s subject ID as the SDK’s expectedSubjectId. A known undo allowance is required. A new rating requires a fresh ticket and new rating ID.
         */
        readonly post: operations["consumeSkipUndo"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/login/config": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /login/config */
        readonly get: operations["getLoginConfig"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/message/v2/harmfulreview": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Submit a review action for a flagged message
         * @description The action requires the recipient's current native moderation prompt and the exact flagged message. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["submitHarmfulMessageReview"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/message/v2/harmfulreview/unmute": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Unmute harmful-message reviews
         * @description This operation changes the account's moderation state and depends on the native mute flow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["unmuteHarmfulMessageReviews"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/message/voicenote/transcription": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Retrieve transcripts for selected voice notes
         * @description The Android client gets transcripts for voice notes in the selected chat and joins each response to its known CDN ID. A callable workflow needs the same conversation and attachment binding. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["getVoiceNoteTranscripts"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/metric/analytics/v1": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /metric/analytics/v1
         * @description Requires authentic events from native instrumentation.
         */
        readonly post: operations["postMetricAnalyticsV1"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/metric/v2": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /metric/v2
         * @description Requires authentic events from native instrumentation.
         */
        readonly post: operations["postMetricV2"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/metric/v3/noauth": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /metric/v3/noauth
         * @description Requires authentic events from native instrumentation.
         */
        readonly post: operations["postMetricV3Noauth"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/notification/v1/inbox": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /notification/v1/inbox */
        readonly get: operations["getNotificationV1Inbox"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/notification/v1/settings": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /notification/v1/settings */
        readonly get: operations["getNotificationSettings"];
        readonly put?: never;
        /**
         * POST /notification/v1/settings
         * @description Supply a push token issued to the configured device.
         */
        readonly post: operations["registerPushToken"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/notification/v1/settings/chat": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Set notifications for one active match
         * @description Read the exact active connection within one minute. Supply its subject ID as senderId. The write consumes that observation. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["setChatNotificationSettings"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/notification/v1/settings/chats": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /notification/v1/settings/chats */
        readonly get: operations["getNotificationV1SettingsChats"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/notifications/v1/interaction": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Record a native notification interaction
         * @description Requires an authentic emitted notification and interaction event from native instrumentation. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["recordTemplatedNotificationInteraction"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/offers/eligible": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /offers/eligible */
        readonly get: operations["getOffersEligible"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/offers/v2/eligible": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /** POST /offers/v2/eligible */
        readonly post: operations["postOffersV2Eligible"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/orbit/configuration": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        /**
         * Update Orbit configuration
         * @description The update requires current Orbit feature state and explicit changes to the account's configuration. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly patch: operations["updateOrbitConfiguration"];
        readonly trace?: never;
    };
    readonly "/orbit/drop": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Request an Orbit drop
         * @description This operation participates in the native Orbit drop and reveal workflow. The account's current drop eligibility and lifecycle require verification. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["requestOrbitDrop"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/preference/v2/pool-health": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /** POST /preference/v2/pool-health */
        readonly post: operations["postPreferenceV2PoolHealth"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/preference/v2/selected": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /preference/v2/selected */
        readonly get: operations["getSelfPreferences"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        /**
         * PATCH /preference/v2/selected
         * @description Send one sparse object in an array. Ranges require minimum ≤ maximum. Polygon points are longitude/latitude pairs. Choose either radius or polygon fields.
         */
        readonly patch: operations["updateSelfPreferences"];
        readonly trace?: never;
    };
    readonly "/presence.v1.PresenceService/Connect": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /presence.v1.PresenceService/Connect
         * @description Internal foreground exchange for a confirmed chat action. An acknowledgment must identify the session account.
         */
        readonly post: operations["presenceConnect"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/profilestate/basics/missing": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Read the account's missing profile basics
         * @description HTTP 200 response validated live on December 1, 2026.
         */
        readonly get: operations["getMissingProfileBasics"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/profilestate/profile": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /profilestate/profile */
        readonly get: operations["getProfilestateProfile"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/prompts": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /** POST /prompts */
        readonly post: operations["listPrompts"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/rate/v1/match": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /rate/v1/match
         * @description Read the exact active connection first. Use the configured session ID and a stable rating ID with the captured connection/block payload.
         */
        readonly post: operations["removeMatch"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/rate/v2/initiate": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /rate/v2/initiate
         * @description Use the current recommendation ticket and session. Likes and notes need one fetched asset or answer. Notes require the exact cleared text and review ID. Skips take no content.
         */
        readonly post: operations["rateOrSkipUser"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/rate/v2/respond": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /rate/v2/respond
         * @description Accept a standard incoming Like using the current queue or an exact account-bound Like detail. Use the configured session ID.
         */
        readonly post: operations["respondToRate"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/rec/v2": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /rec/v2
         * @description Use the session account as playerId. The SDK revalidates matching responses with If-None-Match.
         */
        readonly post: operations["getRecommendations"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/report/config": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /report/config */
        readonly get: operations["getReportConfig"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/review/request": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /review/request */
        readonly get: operations["getReviewRequest"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/selfieverification": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /selfieverification */
        readonly get: operations["getSelfieverification"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/selfieverification/consent": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Record consent for a selfie verification flow
         * @description Requires the actual native biometrics disclosure and affirmative choices for that version and verification source. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["submitSelfieVerificationConsent"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/selfieverification/consent/disclaimer": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Read the selfie verification disclosure
         * @description Returns the native disclosure content. The Android decoder defaults omitted content and footer lists to empty. HTTP 200 response validated live on December 1, 2026.
         */
        readonly get: operations["getSelfieVerificationDisclaimer"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/selfieverification/eligibility": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /selfieverification/eligibility */
        readonly get: operations["getSelfieverificationEligibility"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/selfieverification/facetec/devicekey": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Get the FaceTec SDK device key
         * @description Requires the native FaceTec initialization and device-verification workflow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly get: operations["getFaceTecDeviceKey"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/selfieverification/v2/liveness-check": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Submit a native liveness check
         * @description Requires the native liveness SDK's authentically generated scan request and the matching biometrics consent. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["submitSelfieLivenessCheck"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/selfieverification/v2/submit": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Submit a native selfie verification scan
         * @description Requires the native verification SDK's authentically generated scan request and the matching biometrics consent. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["submitSelfieVerificationScan"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/standouts/curateddiscover": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Read the current Curated Discover recommendations
         * @description HTTP 200 response validated live on December 1, 2026.
         */
        readonly get: operations["getCuratedDiscover"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/standouts/v3": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * GET /standouts/v3
         * @description The SDK revalidates matching responses using the native ETag request header.
         */
        readonly get: operations["getStandouts"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/statement/copy": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Read the native ban-notice copy
         * @description The Android ban-notice screen loads this after the current appeal and account email checks, then reuses the copy. The iOS client labels HTTP 433 repeatRequestForbidden and excludes it from its retry path. Live check on December 1, 2026 returned HTTP 433. The success schema is artifact-derived.
         */
        readonly get: operations["getAppealNoticeCopy"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/statement/removedcontent": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /statement/removedcontent */
        readonly get: operations["getStatementRemovedcontent"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/statement/removedcontent/acknowledge": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Acknowledge the current removed-content notice
         * @description Requires the native moderation review and eligibility check. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["acknowledgeRemovedContent"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/statement/removedcontent/acknowledge/batch": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Acknowledge selected removed-content notices
         * @description Requires the native moderation review and eligibility check. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["acknowledgeRemovedContentBatch"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/statement/warning": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /statement/warning */
        readonly get: operations["getStatementWarning"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/store/boost": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /store/boost */
        readonly get: operations["getStoreBoost"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/store/boost/activate": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /store/boost/activate
         * @description Activates one owned Boost. Read a positive Boost balance and inactive state within the prior minute.
         */
        readonly post: operations["activateBoost"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/store/v2/account": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /store/v2/account */
        readonly get: operations["getAccountInfo"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/store/v2/subscription": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /store/v2/subscription
         * @description Synchronizes an existing App Store transaction using the native billing flow.
         */
        readonly post: operations["postStoreV2Subscription"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/store/v6/product": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /** POST /store/v6/product */
        readonly post: operations["postStoreV6Product"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/circle/progress": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /user/circle/progress */
        readonly get: operations["getUserCircleProgress"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/config": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /user/config */
        readonly get: operations["getUserConfig"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/export": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Download an existing account export
         * @description The Android declaration returns a raw body. The download and sensitive file handling flow need separate support. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly get: operations["downloadUserExport"];
        readonly put?: never;
        /**
         * Request a new account export
         * @description This starts processing account data. Exact wire category values and eligibility need verification. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["requestUserExport"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/export/status": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * GET /user/export/status
         * @description Reads an existing export’s status. Treat any returned download URL as private.
         */
        readonly get: operations["getExportStatus"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/pause": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Change the timed account pause state
         * @description Duration selection and its relationship to the profile pause control need verification. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["updateTimedPause"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/repeat": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * GET /user/repeat
         * @description The native Repeat action’s effect on recommendation state is unverified. Provided for native workflow reference.
         */
        readonly get: operations["repeatProfiles"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/v2/curateddiscover/feedback": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Record feedback on one Curated Discover impression
         * @description The native caller uses the current recommendation context. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["recordCuratedDiscoverFeedback"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/v2/curateddiscover/feedback/batch": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Record native feedback on a selected Curated Discover profile
         * @description The native caller uses the current exposure context and selected feedback options. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["recordCuratedDiscoverBatchFeedback"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/v2/profile/email": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        /**
         * Update account email
         * @description The account email change and verification lifecycle need separate handling. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly put: operations["updateProfileEmail"];
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/v2/usertraits": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Read the current account's identity and preference traits
         * @description HTTP 200 response validated live on December 1, 2026.
         */
        readonly get: operations["getUserTraits"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/v2/usertraits/identity": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        /**
         * Update identity traits
         * @description The native caller binds changes to the current trait state and the trait selection workflow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly put: operations["updateIdentityTraits"];
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/v2/usertraits/identity_preference_opt_out": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Read the identity-preference opt-out setting
         * @description HTTP 200 response validated live on December 1, 2026.
         */
        readonly get: operations["getTraitPreferenceOptOut"];
        readonly put?: never;
        /**
         * Set the identity-preference opt-out setting
         * @description Android confirms the request body. The iOS serializer and update lifecycle remain unverified. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["updateTraitPreferenceOptOut"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/v2/usertraits/preference": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        /**
         * Update preference traits
         * @description The native caller binds changes to the current trait state and the trait selection workflow. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly put: operations["updatePreferenceTraits"];
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/v3": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /user/v3 */
        readonly get: operations["getSelfProfile"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        /**
         * PATCH /user/v3
         * @description Send only the profile fields or account flags to change.
         */
        readonly patch: operations["updateSelfProfile"];
        readonly trace?: never;
    };
    readonly "/user/v3/chat_insights_opt_out": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /user/v3/chat_insights_opt_out */
        readonly get: operations["getUserV3ChatInsightsOptOut"];
        readonly put?: never;
        /**
         * Set the chat insights opt-out setting
         * @description Android confirms the write body. The retained iOS reads include a locked state and the write serializer remains unverified. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["updateChatInsightsOptOut"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/v3/public": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /user/v3/public
         * @description Send up to 21 distinct IDs and the view token from the corresponding native listing.
         */
        readonly post: operations["getPublicProfiles"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/user/v3/relocationlimit": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /user/v3/relocationlimit */
        readonly get: operations["getUserV3Relocationlimit"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/v1/logs": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /v1/logs
         * @description Requires authentic events from native instrumentation.
         */
        readonly post: operations["postV1Logs"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/v1/metrics": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * POST /v1/metrics
         * @description Requires authentic events from native instrumentation.
         */
        readonly post: operations["postV1Metrics"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/v1/personalized": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /** POST /v1/personalized */
        readonly post: operations["postV1Personalized"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/verificationstate/consent": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Record consent to a requested verification
         * @description Requires the verification type presented by the native workflow and the user's affirmative consent. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["submitVerificationConsent"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/verificationstate/pending": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * Read pending verifications for the signed-in account
         * @description Returns pending requests with their opaque request ID, verification type, and reason. Authenticated read only. HTTP 200 response validated live on December 1, 2026.
         */
        readonly get: operations["getPendingVerifications"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/video/{asset}": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /**
         * GET /video/{asset}
         * @description Use the exact native CDN URL. Media GETs carry no account credentials or redirects. The SDK accepts one byte range.
         */
        readonly get: operations["getVideoAsset"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/wemet/config": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /wemet/config */
        readonly get: operations["getWemetConfig"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/wemet/survey": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly get?: never;
        readonly put?: never;
        /**
         * Save progress in the We Met survey
         * @description The write targets a selected participant and requires the exact native survey card reached by the account. Wire contract derived from native artifacts. Server behavior is unverified.
         */
        readonly post: operations["saveWeMetSurveyProgress"];
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/wemet/surveystatus": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /wemet/surveystatus */
        readonly get: operations["getWemetSurveystatus"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
    readonly "/whatworks/v1/guides": {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        /** GET /whatworks/v1/guides */
        readonly get: operations["getWhatworksV1Guides"];
        readonly put?: never;
        readonly post?: never;
        readonly delete?: never;
        readonly options?: never;
        readonly head?: never;
        readonly patch?: never;
        readonly trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /**
         * VoiceNoteUrlResponse
         * @description An expiring native playback URL. Keep it out of long-lived caches and logs.
         */
        readonly VoiceNoteUrlResponse: {
            readonly url: string;
        };
        /** RangeDetails */
        readonly RangeDetails: {
            /** Format: int32 */
            readonly max?: number | null;
            /** Format: int32 */
            readonly min?: number | null;
        };
        readonly RatingLimit: null | ({
            readonly likes?: number;
            readonly skipUndos?: number;
            readonly snoozes?: number;
            readonly superlikes?: number;
        } & {
            readonly [key: string]: unknown;
        });
        /**
         * Preferences
         * @description Sparse preference PATCH item. None is omitted; false, zero and empty lists are explicit.
         *     Values use native wire units/IDs; no distance or coordinate conversion is performed.
         */
        readonly PreferencesUpdateRequest: readonly {
            readonly children?: readonly number[];
            readonly datingIntentions?: readonly number[];
            /** Dealbreakers */
            readonly dealbreakers?: {
                readonly children?: boolean;
                readonly datingIntentions?: boolean;
                readonly distancePolygon?: boolean;
                readonly drinking?: boolean;
                readonly drugs?: boolean;
                readonly educationAttained?: boolean;
                readonly ethnicities?: boolean;
                readonly familyPlans?: boolean;
                /** GenderedDealbreaker */
                readonly genderedAge?: {
                    readonly 0?: boolean;
                    readonly 1?: boolean;
                    readonly 3?: boolean;
                };
                /** GenderedDealbreaker */
                readonly genderedHeight?: {
                    readonly 0?: boolean;
                    readonly 1?: boolean;
                    readonly 3?: boolean;
                };
                readonly marijuana?: boolean;
                readonly maxDistance?: boolean;
                readonly politics?: boolean;
                readonly priorityOrder?: readonly string[];
                readonly relationshipTypes?: boolean;
                readonly religions?: boolean;
                readonly selfieVerified?: boolean;
                readonly smoking?: boolean;
            };
            /** Format: int32 */
            readonly distanceFilterType?: number;
            readonly distancePolygon?: readonly (readonly number[])[];
            readonly drinking?: readonly number[];
            readonly drugs?: readonly number[];
            readonly educationAttained?: readonly number[];
            readonly ethnicities?: readonly number[];
            readonly familyPlans?: readonly number[];
            readonly genderPreferences?: readonly number[];
            /** GenderedRange */
            readonly genderedAgeRanges?: {
                /** RangeDetails */
                readonly 0?: {
                    /** Format: int32 */
                    readonly max: number;
                    /** Format: int32 */
                    readonly min: number;
                };
                /** RangeDetails */
                readonly 1?: {
                    /** Format: int32 */
                    readonly max: number;
                    /** Format: int32 */
                    readonly min: number;
                };
                /** RangeDetails */
                readonly 3?: {
                    /** Format: int32 */
                    readonly max: number;
                    /** Format: int32 */
                    readonly min: number;
                };
            };
            /** GenderedRange */
            readonly genderedHeightRanges?: {
                /** RangeDetails */
                readonly 0?: {
                    /** Format: int32 */
                    readonly max: number;
                    /** Format: int32 */
                    readonly min: number;
                };
                /** RangeDetails */
                readonly 1?: {
                    /** Format: int32 */
                    readonly max: number;
                    /** Format: int32 */
                    readonly min: number;
                };
                /** RangeDetails */
                readonly 3?: {
                    /** Format: int32 */
                    readonly max: number;
                    /** Format: int32 */
                    readonly min: number;
                };
            };
            readonly marijuana?: readonly number[];
            /** Format: int32 */
            readonly maxDistance?: number;
            readonly politics?: readonly number[];
            readonly relationshipTypes?: readonly number[];
            readonly religions?: readonly number[];
            /** Format: int32 */
            readonly selfieVerifiedV2?: number;
            readonly smoking?: readonly number[];
        }[];
        /**
         * ProfileUpdateRequest
         * @description PATCH /user/v3 envelope. Controls may be sent without a profile object.
         */
        readonly ProfileUpdateRequest: {
            readonly circleOptIn?: boolean;
            readonly lastActiveOptIn?: boolean;
            readonly paused?: boolean;
            /**
             * ProfileUpdate
             * @description Sparse editable profile fields, separate from the user-control envelope.
             */
            readonly profile?: {
                readonly birthday?: string;
                readonly children?: {
                    /** @enum {integer} */
                    readonly value: 0 | 1 | 2;
                    readonly visible: boolean;
                };
                readonly datingIntention?: {
                    /** @enum {integer} */
                    readonly value: 0 | 1 | 2 | 3 | 4 | 5 | 6;
                    readonly visible: boolean;
                };
                readonly datingIntentionText?: string;
                readonly drinking?: {
                    /** @enum {integer} */
                    readonly value: 0 | 1 | 2 | 3;
                    readonly visible: boolean;
                };
                readonly drugs?: {
                    /** @enum {integer} */
                    readonly value: 0 | 1 | 2 | 3;
                    readonly visible: boolean;
                };
                /** @enum {integer} */
                readonly educationAttained?: 0 | 1 | 2 | 3;
                readonly educations?: {
                    readonly value: readonly string[];
                    readonly visible: boolean;
                };
                readonly ethnicities?: {
                    readonly value: readonly (0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10)[];
                    readonly visible: boolean;
                };
                readonly ethnicitiesText?: string;
                readonly familyPlans?: {
                    /** Format: int32 */
                    readonly value: number;
                    readonly visible: boolean;
                };
                readonly firstName?: string;
                /** @enum {integer} */
                readonly genderId?: 0 | 1 | 2;
                readonly genderIdentityId?: {
                    /** Format: int32 */
                    readonly value: number;
                    readonly visible: boolean;
                };
                /** Format: int32 */
                readonly height?: number;
                readonly hometown?: {
                    readonly value: string;
                    readonly visible: boolean;
                };
                readonly jobTitle?: {
                    readonly value: string;
                    readonly visible: boolean;
                };
                readonly languagesSpoken?: {
                    readonly value: readonly number[];
                    readonly visible: boolean;
                };
                readonly lastName?: string;
                /** Location */
                readonly location?: {
                    readonly adminArea1Long?: string;
                    readonly adminArea1Short?: string;
                    readonly adminArea2?: string;
                    readonly countryLong?: string;
                    readonly countryShort?: string;
                    /** Format: double */
                    readonly latitude?: number;
                    readonly locality?: string;
                    /** Format: double */
                    readonly longitude?: number;
                    readonly metroArea?: string;
                    readonly metroAreaV2?: string;
                    readonly name?: string;
                    readonly postalCode?: string;
                    readonly postalSuffix?: string;
                    readonly source?: string;
                    readonly sublocality?: string;
                };
                readonly marijuana?: {
                    /** @enum {integer} */
                    readonly value: 0 | 1 | 2 | 3;
                    readonly visible: boolean;
                };
                readonly matchNote?: string;
                readonly pets?: {
                    readonly value: readonly number[];
                    readonly visible: boolean;
                };
                readonly politics?: {
                    /** @enum {integer} */
                    readonly value: 0 | 1 | 2 | 3 | 4 | 5;
                    readonly visible: boolean;
                };
                readonly pronouns?: {
                    readonly value: readonly number[];
                    readonly visible: boolean;
                };
                readonly relationshipTypeIds?: {
                    readonly value: readonly (0 | 1 | 2 | 3 | 4)[];
                    readonly visible: boolean;
                };
                readonly relationshipTypesText?: string;
                readonly religions?: {
                    readonly value: readonly (0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11)[];
                    readonly visible: boolean;
                };
                readonly sexualOrientations?: {
                    readonly value: readonly number[];
                    readonly visible: boolean;
                };
                readonly smoking?: {
                    /** @enum {integer} */
                    readonly value: 0 | 1 | 2 | 3;
                    readonly visible: boolean;
                };
                readonly works?: {
                    readonly value: string;
                    readonly visible: boolean;
                };
                readonly zodiac?: {
                    /** Format: int32 */
                    readonly value: number;
                    readonly visible: boolean;
                };
            };
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    readonly getAppealStatus: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly userId: string;
                        readonly reason?: string | null;
                        readonly decision?: string | null;
                        readonly status?: string | null;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly submitAccountAppeal: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly reason: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly appealRemovedContent: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly contentId: string;
                    readonly reason: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postAttestationV1Challenge: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly challenge: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postAttestationV1IosAssert: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly assertionObject: string;
                    readonly challenge: string;
                    readonly keyId: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly assertExpiration: string;
                        readonly attestExpiration: string;
                        readonly expiration: string;
                        readonly success: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postAttestationV1IosAttest: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly attestationObject: string;
                    readonly challenge: string;
                    readonly keyId: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly success: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly resolveAuthConflict: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly selection: string;
                    readonly token?: string | null;
                    readonly googleIdToken?: string | null;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly identityId?: string | null;
                        readonly token?: string | null;
                        /** Format: date-time */
                        readonly expires?: string | null;
                        readonly migratedUser?: boolean | null;
                        readonly returningUser?: boolean | null;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly validateDeviceAuthChallenge: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly code: string;
                    readonly caseId: string;
                    readonly installId: string;
                    readonly deviceId: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly identityId?: string | null;
                        readonly token?: string | null;
                        /** Format: date-time */
                        readonly expires?: string | null;
                        readonly migratedUser?: boolean | null;
                        readonly returningUser?: boolean | null;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly addGoogleCredentials: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly googleIdToken: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly email?: string | null;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly signInWithGoogle: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly installId: string;
                    readonly deviceId: string;
                    readonly googleIdToken: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly identityId?: string | null;
                        readonly token?: string | null;
                        /** Format: date-time */
                        readonly expires?: string | null;
                        readonly migratedUser?: boolean | null;
                        readonly returningUser?: boolean | null;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly removeGoogleCredentials: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly logoutAccount: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly lookupGoogleAccount: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly googleIdToken: string;
                    readonly deviceId: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly exists: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly refreshAccountCredentials: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly identityId?: string | null;
                        readonly token?: string | null;
                        /** Format: date-time */
                        readonly expires?: string | null;
                        readonly migratedUser?: boolean | null;
                        readonly returningUser?: boolean | null;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getAuthSettings: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly appleAuthed: boolean;
                        readonly facebookAuthed: boolean;
                        readonly googleAuthed: boolean;
                        readonly smsAuthed: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly addFirebaseSmsCredentials: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly token: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly signInWithFirebaseSms: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly installId: string;
                    readonly deviceId: string;
                    readonly token: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly identityId?: string | null;
                        readonly token?: string | null;
                        /** Format: date-time */
                        readonly expires?: string | null;
                        readonly migratedUser?: boolean | null;
                        readonly returningUser?: boolean | null;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly updateSmsV2Credentials: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly installId: string;
                    readonly deviceId: string;
                    readonly phoneNumber: string;
                    readonly otp: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly submitSmsOtp: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly deviceId: string;
                    readonly installId: string;
                    readonly otp: string;
                    readonly phoneNumber: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly expires: string;
                        readonly identityId: string;
                        readonly migratedUser: boolean;
                        readonly returningUser: boolean;
                        readonly token: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly initiateSmsLogin: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly deviceId: string;
                    readonly phoneNumber: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getPermissions: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly permissions: readonly string[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getBoost: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly end?: string;
                        readonly start?: string;
                        readonly type?: number;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getBoostBystart: {
        readonly parameters: {
            readonly query: {
                readonly start: string;
            };
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly end: string;
                        readonly numLikes: number;
                        readonly numViewed: number;
                        readonly start: string;
                        readonly type: number;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getBpyk: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly people: readonly ({
                            readonly emails: readonly string[];
                            readonly id: string;
                            readonly name: string;
                            readonly phones: readonly string[];
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly authorizePhotoUpload: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly params: {
                        readonly phash: string;
                        readonly tags: string;
                    };
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        /** Format: date-time */
                        readonly expires: string;
                        readonly key: string;
                        readonly timestamp: string;
                        readonly token: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly authorizeVoiceNotePlayback: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly subjectId: string;
                    readonly cdnId: string;
                };
            };
        };
        readonly responses: {
            /** @description Expiring signed playback URL. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": components["schemas"]["VoiceNoteUrlResponse"];
                };
            };
        };
    };
    readonly chatCreateConversation: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/grpc": string;
            };
        };
        readonly responses: {
            /** @description HTTP status. gRPC status and trailers determine RPC success. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/grpc": string;
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly chatListConversations: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/grpc": string;
            };
        };
        readonly responses: {
            /** @description HTTP status. gRPC status and trailers determine RPC success. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/grpc": string;
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly chatListMessages: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/grpc": string;
            };
        };
        readonly responses: {
            /** @description HTTP status. gRPC status and trailers determine RPC success. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/grpc": string;
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly chatSendMessage: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/grpc": string;
            };
        };
        readonly responses: {
            /** @description HTTP status. gRPC status and trailers determine RPC success. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/grpc": string;
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly chatSubscribe: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/grpc": string;
            };
        };
        readonly responses: {
            /** @description HTTP status. gRPC status and trailers determine RPC success. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/grpc": string;
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postClienttelemetryauthToken: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly token: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly resendDeviceVerificationCode: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly caseId: string;
                    readonly deviceId: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly resendAccountEmailCode: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly validateAccountEmailCode: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly code: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getConfigSafetyarticles: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly categories: readonly ({
                            readonly articles: readonly ({
                                readonly id: string;
                                readonly subtitle: string;
                                readonly title: string;
                                readonly url: string;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly category_code: string;
                            readonly id: string;
                            readonly name: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly featured: readonly ({
                            readonly id: string;
                            readonly subtitle: string;
                            readonly title: string;
                            readonly url: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getConfigV3: {
        readonly parameters: {
            readonly query: {
                readonly country: string;
            };
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly ageGate: {
                            readonly shouldConfirmAge: boolean;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly cpuMeasureThreshold: number;
                        readonly customBoundaries: {
                            readonly enabled: boolean;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly endorsement: {
                            readonly isNew: boolean;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly geographicAgeRestrictions: readonly string[];
                        readonly geographicRestrictions: readonly string[];
                        readonly imageModeration: string;
                        readonly isAuthZEnabled: boolean;
                        readonly matchNote: {
                            readonly isNew: boolean;
                            readonly maxChars: number;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly metrics: {
                            readonly invitationCopyMetrics: boolean;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly nonbinary: {
                            readonly shouldShowGenderNewBadge: boolean;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly potentialsExposureBoost: {
                            readonly voiceExposurePercentage: number;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly profileCompletion: {
                            readonly captionsRequired: number;
                            readonly photosRequired: number;
                            readonly promptsRequired: number;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly transcription: {
                            readonly voiceNotesEnabled: boolean;
                            readonly voicePromptsEnabled: boolean;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly vices: {
                            readonly drinking: readonly number[];
                            readonly drugs: readonly number[];
                            readonly marijuana: readonly number[];
                            readonly smoking: readonly number[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly virtues: {
                            readonly datingIntentions: readonly number[];
                            readonly educationAttained: readonly number[];
                            readonly languagesSpoken: readonly number[];
                            readonly politics: readonly number[];
                            readonly relationshipTypes: readonly number[];
                            readonly religions: readonly number[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly vitalBadges: {
                            readonly datingIntentions: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly education: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly ethnicities: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly familyPlans: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly genders: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly languagesSpoken: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly pets: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly politics: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly pronouns: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly relationshipTypes: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly religions: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly sexualOrientations: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly zodiac: {
                                readonly isNew: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly vitals: {
                            readonly children: readonly number[];
                            readonly ethnicities: readonly number[];
                            readonly familyPlans: readonly number[];
                            readonly genderIdentities: readonly number[];
                            readonly genderIdentityGroups: {
                                readonly 0: readonly number[];
                                readonly 1: readonly number[];
                                readonly 2: readonly number[];
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly genders: readonly number[];
                            readonly pets: readonly number[];
                            readonly pronouns: readonly number[];
                            readonly sexualOrientations: readonly number[];
                            readonly zodiac: readonly number[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly voicePrompts: {
                            readonly shouldShowVoicePromptsHalfSheet: boolean;
                            readonly shouldShowVoicePromptsSettingsNudge: boolean;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly voicePromptsContextualNudge: {
                            readonly shouldShowVoicePromptsNudge: boolean;
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getConfigV3Preferences: {
        readonly parameters: {
            readonly query: {
                readonly country: string;
            };
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly ageRange: {
                            readonly max: number;
                            readonly min: number;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly genderedAgeRanges: {
                            readonly 0: {
                                readonly max: number;
                                readonly min: number;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly 1: {
                                readonly max: number;
                                readonly min: number;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly 3: {
                                readonly max: number;
                                readonly min: number;
                            } & {
                                readonly [key: string]: unknown;
                            };
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly genderedHeightRanges: {
                            readonly 0: {
                                readonly max: number;
                                readonly min: number;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly 1: {
                                readonly max: number;
                                readonly min: number;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly 3: {
                                readonly max: number;
                                readonly min: number;
                            } & {
                                readonly [key: string]: unknown;
                            };
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly heightRange: {
                            readonly max: number;
                            readonly min: number;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly maxDistance: number;
                        readonly vices: {
                            readonly drinking: readonly number[];
                            readonly drugs: readonly number[];
                            readonly marijuana: readonly number[];
                            readonly smoking: readonly number[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly virtues: {
                            readonly datingIntentions: readonly number[];
                            readonly educationAttained: readonly number[];
                            readonly politics: readonly number[];
                            readonly relationshipTypes: readonly number[];
                            readonly religions: readonly number[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly vitals: {
                            readonly children: readonly number[];
                            readonly ethnicities: readonly number[];
                            readonly familyPlans: readonly number[];
                            readonly genderPreferences: readonly number[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly putConnectionHide: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly subjectId: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 202. */
            readonly 202: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly recordLaneNudgeView: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly subjectId: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly recordPhoneNumberExchange: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly subjectId: string;
                    /** Format: date-time */
                    readonly exchanged: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getConnectionDetail: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path: {
                readonly subjectId: string;
            };
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly chatEnded: boolean;
                        readonly chatEndedByMe: boolean;
                        readonly initiatedWith: string;
                        readonly initiatorId: string;
                        readonly isHidden: boolean;
                        readonly originatedFromPriorityLike: boolean;
                        readonly receivedTime: string;
                        readonly sentContent: readonly ({
                            readonly photo?: {
                                readonly boundingBox: {
                                    readonly bottomRight: {
                                        readonly x: number;
                                        readonly y: number;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly topLeft: {
                                        readonly x?: number;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly cdnId?: string;
                                readonly contentId?: string;
                                readonly url: string;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly video?: {
                                readonly boundingBox: {
                                    readonly bottomRight: {
                                        readonly x: number;
                                        readonly y: number;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly topLeft: {
                                        readonly x?: number;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly cdnId: string;
                                readonly contentId: string;
                                readonly promptId?: string;
                                readonly thumbnail: string;
                                readonly url: string;
                            } & {
                                readonly [key: string]: unknown;
                            };
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly sentTime: string;
                        readonly showLaneButtons: boolean;
                        readonly showLaneNudge: boolean;
                        readonly source: string;
                        readonly subjectId: string;
                        readonly viewToken: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly unhideConnection: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly subjectId: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly removePastMatchFromReporting: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly subjectId: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly listConnections: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly connections: readonly ({
                            readonly chatEnded: boolean;
                            readonly chatEndedByMe: boolean;
                            readonly initiatedWith: string;
                            readonly initiatorId: string;
                            readonly isHidden: boolean;
                            readonly lastReplied?: number;
                            readonly originatedFromPriorityLike: boolean;
                            readonly receivedTime: string;
                            readonly sentContent: readonly ({
                                readonly comment?: string;
                                readonly photo?: {
                                    readonly boundingBox: {
                                        readonly bottomRight: {
                                            readonly x: number;
                                            readonly y: number;
                                        } & {
                                            readonly [key: string]: unknown;
                                        };
                                        readonly topLeft: {
                                            readonly x?: number;
                                        } & {
                                            readonly [key: string]: unknown;
                                        };
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly cdnId?: string;
                                    readonly contentId?: string;
                                    readonly url: string;
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly prompt?: {
                                    readonly answer: string;
                                    readonly contentId: string;
                                    readonly question: string;
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly video?: {
                                    readonly boundingBox: {
                                        readonly bottomRight: {
                                            readonly x: number;
                                            readonly y: number;
                                        } & {
                                            readonly [key: string]: unknown;
                                        };
                                        readonly topLeft: {
                                            readonly x?: number;
                                        } & {
                                            readonly [key: string]: unknown;
                                        };
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly cdnId: string;
                                    readonly contentId: string;
                                    readonly promptId?: string;
                                    readonly thumbnail: string;
                                    readonly url: string;
                                } & {
                                    readonly [key: string]: unknown;
                                };
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly sentTime: string;
                            readonly showLaneButtons: boolean;
                            readonly showLaneNudge: boolean;
                            readonly source: string;
                            readonly subjectId: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly viewToken: string;
                        readonly yourTurnMatchLimit: number;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getConsentUserBlocking: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly data: {
                            readonly consents: readonly unknown[];
                            readonly needs_consent: boolean;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly meta: {
                            readonly status: number;
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly submitBlockingConsents: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly consents: readonly {
                        readonly code?: string | null;
                        readonly version?: string | null;
                    }[];
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postConsentUserGet: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly categories: readonly unknown[];
                    readonly consents: readonly unknown[];
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly data: {
                            readonly categories: readonly ({
                                readonly changeable: boolean;
                                readonly code: string;
                                readonly default_value: boolean;
                                readonly default_value_changeable: boolean;
                                readonly description: string;
                                readonly enabled: boolean;
                                readonly requires_input: boolean;
                                readonly title: string;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly consents: readonly ({
                                readonly category_code: string;
                                readonly changeable: boolean;
                                readonly code: string;
                                readonly default_value: boolean;
                                readonly enabled: boolean;
                                readonly metadata: readonly (readonly ({
                                    readonly key: string;
                                    readonly url?: string;
                                    readonly value: string;
                                } & {
                                    readonly [key: string]: unknown;
                                })[])[];
                                readonly requires_input: boolean;
                                readonly title: string;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly meta: {
                            readonly status: number;
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getConsentUserMessage: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly data: {
                            readonly consents: readonly unknown[];
                            readonly needs_consent: boolean;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly meta: {
                            readonly status: number;
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly submitMessageConsents: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly consents: readonly {
                        readonly code?: string | null;
                    }[];
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly updateCookieConsentChoices: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly categories: readonly {
                        readonly code: string;
                        readonly enabled?: boolean;
                        readonly requires_input?: boolean;
                        readonly default_value?: boolean;
                    }[];
                    readonly consents: readonly {
                        readonly code: string;
                        readonly enabled?: boolean;
                        readonly requires_input?: boolean;
                        readonly category_code: string;
                    }[];
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly data: {
                            readonly categories: readonly Record<string, never>[];
                            readonly consents: readonly Record<string, never>[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly evaluateAnswer: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly promptId: string;
                    readonly answer: string;
                };
            };
        };
        readonly responses: {
            /** @description Native draft evaluation result. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly detail?: string | null;
                        readonly evaluation?: string | null;
                        readonly feedbackToken?: string | null;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly updateAnswers: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": readonly {
                    readonly position: number;
                    readonly questionId: string;
                    readonly textAnswer?: {
                        readonly response: string;
                    };
                    readonly voiceAnswer?: {
                        readonly cdnId: string;
                        readonly cdnUrl: string;
                        readonly waveform: string;
                    };
                }[];
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly saveDateIdeas: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly options: readonly string[];
                    readonly timeOptions?: readonly string[];
                    readonly noTimeOption?: boolean;
                };
            };
        };
        readonly responses: {
            /** @description Content identifier returned by the native adapter. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly contentId: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly updateActiveEndorsements: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly endorsement_ids: readonly string[];
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly createEphemeralAnswer: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly promptId: string;
                    readonly answerText: string;
                    readonly backgroundId?: number;
                    readonly cdnId?: string;
                    readonly photoUrl?: string;
                    readonly width?: number;
                    readonly height?: number;
                };
            };
        };
        readonly responses: {
            /** @description The Android DTO includes the assigned ID and dates. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly contentId?: string | null;
                        /** Format: date-time */
                        readonly created?: string;
                        /** Format: date-time */
                        readonly expiresAt?: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly putContentV1Photos: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly photos: readonly {
                        readonly boundingBox: {
                            readonly bottomRight: {
                                readonly x: number;
                                readonly y: number;
                            };
                            readonly topLeft: {
                                readonly x: number;
                                readonly y: number;
                            };
                        };
                        readonly cdnId: string;
                        readonly contentId?: string;
                        readonly height: number;
                        readonly pHash: string;
                        readonly selfieVerified: boolean;
                        readonly source: string;
                        readonly sourceId: string;
                        readonly url: string;
                        readonly width: number;
                        readonly caption?: string;
                        readonly location?: string;
                        readonly promptId?: string;
                        readonly videoUrl?: string;
                        readonly videos?: readonly {
                            readonly height?: number;
                            readonly width?: number;
                            readonly url?: string;
                            readonly quality?: string;
                        }[];
                    }[];
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 202. */
            readonly 202: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly createPromptPoll: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly questionId: string;
                    readonly options: readonly string[];
                };
            };
        };
        readonly responses: {
            /** @description Content identifier returned by the native adapter. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly contentId: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getContentSettings: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly isConvoStartersOptIn: boolean;
                        readonly isDynamicContentOrderOptIn: boolean;
                        readonly isSmartPhotoOptIn: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly updateContentSettings: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly isSmartPhotoOptIn?: boolean;
                    readonly isConvoStartersOptIn?: boolean;
                    readonly isDynamicContentOrderOptIn?: boolean;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly createVideoPrompt: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly cdnId: string;
                    readonly videoUrl: string;
                    readonly questionId: string;
                    readonly source: string;
                    readonly boundingBox: {
                        readonly bottomRight: {
                            readonly x: number;
                            readonly y: number;
                        };
                        readonly topLeft: {
                            readonly x: number;
                            readonly y: number;
                        };
                    };
                    readonly thumbnailUrl: string;
                    readonly lengthSeconds: number;
                };
            };
        };
        readonly responses: {
            /** @description Content identifier returned by the native adapter. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly contentId: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getSelfContent: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly content: {
                            readonly answers: readonly ({
                                readonly contentId: string;
                                readonly feedback: {
                                    readonly detail: string;
                                    readonly evaluation: string;
                                    readonly feedbackToken: string;
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly position: number;
                                readonly questionId: string;
                                readonly response: string;
                                readonly transcriptionMetadata: {
                                    readonly [key: string]: unknown;
                                };
                                readonly type: string;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly endorsements?: readonly ({
                                readonly cdnId: string;
                                readonly cdnUrl: string;
                                readonly contentId: string;
                                readonly contentType: number;
                                readonly createdAt: string;
                                readonly endorserName: string;
                                readonly height: number;
                                readonly promptId: string;
                                readonly relationship: string;
                                readonly status: number;
                                readonly transcriptionMetadata: {
                                    readonly [key: string]: unknown;
                                };
                                readonly width: number;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly photos: readonly ({
                                readonly boundingBox: {
                                    readonly bottomRight: {
                                        readonly x: number;
                                        readonly y: number;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly topLeft: {
                                        readonly x: number;
                                        readonly y: number;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly caption: string;
                                readonly cdnId: string;
                                readonly contentId: string;
                                readonly height: number;
                                readonly location: string;
                                readonly pHash: string;
                                readonly selfieVerified: boolean;
                                readonly source: string;
                                readonly sourceId: string;
                                readonly url: string;
                                readonly width: number;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getPublicProfileContent: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly ids: readonly string[];
                    readonly viewToken: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": readonly ({
                        readonly content: {
                            readonly answers: readonly ({
                                readonly cdnId?: string;
                                readonly contentId: string;
                                readonly position: number;
                                readonly questionId: string;
                                readonly response?: string;
                                readonly transcription?: string;
                                readonly transcriptionMetadata: {
                                    readonly languageCode?: string;
                                    readonly status?: string;
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly type: string;
                                readonly url?: string;
                                readonly waveform?: string;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly dateIdea?: {
                                readonly contentId: string;
                                readonly options: readonly string[];
                                readonly timeOptions: readonly string[];
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly endorsements?: readonly ({
                                readonly cdnId?: string;
                                readonly cdnUrl?: string;
                                readonly contentId: string;
                                readonly contentType: number;
                                readonly endorserName: string;
                                readonly lengthSeconds?: number;
                                readonly position: number;
                                readonly promptId: string;
                                readonly relationship: string;
                                readonly textContent?: string;
                                readonly transcription?: string;
                                readonly transcriptionMetadata: {
                                    readonly languageCode?: string;
                                    readonly status?: string;
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly waveform?: string;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly photos: readonly ({
                                readonly boundingBox: {
                                    readonly bottomRight: {
                                        readonly x: number;
                                        readonly y: number;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly topLeft: {
                                        readonly x: number;
                                        readonly y: number;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly caption: string;
                                readonly cdnId: string;
                                readonly contentId: string;
                                readonly height: number;
                                readonly location: string;
                                readonly pHash: string;
                                readonly promptId?: string;
                                readonly selfieVerified: boolean;
                                readonly source: string;
                                readonly sourceId: string;
                                readonly url: string;
                                readonly videoUrl?: string;
                                readonly width: number;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly promptPoll?: {
                                readonly contentId: string;
                                readonly options: readonly string[];
                                readonly questionId: string;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly videoPrompt?: {
                                readonly boundingBox: {
                                    readonly bottomRight: {
                                        readonly x: number;
                                        readonly y: number;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly topLeft: {
                                        readonly x: number;
                                        readonly y: number;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly cdnId: string;
                                readonly contentId: string;
                                readonly questionId: string;
                                readonly thumbnailUrl: string;
                                readonly videoUrl: string;
                            } & {
                                readonly [key: string]: unknown;
                            };
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly userId: string;
                    } & {
                        readonly [key: string]: unknown;
                    })[];
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly updateDlpUser: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly email: string;
                };
            };
        };
        readonly responses: {
            /** @description Complete response contract is unresolved. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly generateEndorsementLink: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    /** @enum {unknown} */
                    readonly guidance_type?: "lighthearted" | "deeper" | "choose" | null;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly link: string;
                    };
                };
            };
        };
    };
    readonly getFlagConfig: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly areYouSureTimeoutMs: number;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getFlagHiddenword: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly tokens: readonly unknown[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly addHiddenWord: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly token: string;
                };
            };
        };
        readonly responses: {
            /** @description Current hidden words after the requested change. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly tokens: readonly string[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly removeHiddenWord: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly token: string;
                };
            };
        };
        readonly responses: {
            /** @description Current hidden words after the requested change. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly tokens: readonly string[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getFlagSettings: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly harmfulCommentAutoFilterOptIn: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly updateHarmfulCommentFilter: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly harmfulCommentAutoFilterOptIn: boolean;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly reviewMessageText: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly receiverId: string;
                    readonly text: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly hcmRunId: string;
                        readonly isHarmful: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly reviewEndChatText: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly receiverId: string;
                    readonly text: string;
                };
            };
        };
        readonly responses: {
            /** @description Text review result. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly hcmRunId: string;
                        readonly isHarmful: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly postFlow: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly flowNames: readonly string[];
                    readonly inflectionCriteria: {
                        readonly cookieConsent: boolean;
                        readonly email: string;
                        readonly gmailEmail: boolean;
                    };
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly flows: readonly ({
                            readonly completed: boolean;
                            readonly currentPosition: number;
                            readonly id: number;
                            readonly name: string;
                            readonly screens: readonly ({
                                readonly completed: boolean;
                                readonly id: number;
                                readonly name: string;
                                readonly progress?: number;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postFlowBasics: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly inflectionCriteria: Record<string, never>;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly flow: {
                            readonly completed: boolean;
                            readonly currentPosition: number;
                            readonly id: number;
                            readonly name: string;
                            readonly screens: readonly unknown[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly activateFreshStart: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native Android declaration returns Unit. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getFreshStartEligibility: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly eligible: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly chatWatch: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/grpc": string;
            };
        };
        readonly responses: {
            /** @description HTTP status. gRPC status and trailers determine RPC success. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/grpc": string;
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly deleteAccountIdentity: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly registerDeviceInstall: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly installId: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 201. */
            readonly 201: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getIdVerificationLink: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly verificationLink: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly requestIdVerificationLink: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    /** @enum {string} */
                    readonly entrypoint: "DOB" | "SOR";
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly verificationLink: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getIdVerificationStatus: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly status: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly submitIdVerificationSession: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly consentID: string;
                    readonly requestBlob: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly responseBlob: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getImageAsset: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path: {
                readonly asset: string;
            };
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "image/jpeg": string;
                    readonly "image/webp": string;
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postInappnotificationsV1View: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly contextKey: string;
                    readonly contextValue: string;
                    readonly notificationType: string;
                    readonly viewedAt: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 201. */
            readonly 201: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getInappnotificationsV1Views: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly notifications: readonly ({
                            readonly notificationType: string;
                            readonly variants: readonly ({
                                readonly viewedAt: readonly string[];
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getLikeSubject: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path: {
                readonly subjectId: string;
            };
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly created: string;
                        readonly initiatedWith: string;
                        readonly playerId: string;
                        readonly rating: {
                            readonly content: readonly ({
                                readonly photo: {
                                    readonly boundingBox: {
                                        readonly bottomRight: {
                                            readonly x: number;
                                            readonly y: number;
                                        } & {
                                            readonly [key: string]: unknown;
                                        };
                                        readonly topLeft: {
                                            readonly x: number;
                                            readonly y: number;
                                        } & {
                                            readonly [key: string]: unknown;
                                        };
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly cdnId: string;
                                    readonly contentId: string;
                                    readonly url: string;
                                } & {
                                    readonly [key: string]: unknown;
                                };
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly source: string;
                        readonly subjectId: string;
                        readonly viewToken: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly listLikes: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly hiddenLikes: readonly unknown[];
                        readonly likes: readonly ({
                            readonly created: string;
                            readonly initiatedWith: string;
                            readonly playerId: string;
                            readonly rating: {
                                readonly content: readonly ({
                                    readonly comment?: string;
                                    readonly photo?: {
                                        readonly boundingBox: {
                                            readonly bottomRight: {
                                                readonly x: number;
                                                readonly y: number;
                                            } & {
                                                readonly [key: string]: unknown;
                                            };
                                            readonly topLeft: {
                                                readonly x: number;
                                                readonly y: number;
                                            } & {
                                                readonly [key: string]: unknown;
                                            };
                                        } & {
                                            readonly [key: string]: unknown;
                                        };
                                        readonly cdnId: string;
                                        readonly contentId: string;
                                        readonly url: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly prompt?: {
                                        readonly answer: string;
                                        readonly contentId: string;
                                        readonly question: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                })[];
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly showMatchNote?: boolean;
                            readonly source: string;
                            readonly subjectId: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly sortedLikes: readonly ({
                            readonly data: readonly ({
                                readonly id: string;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly sortID: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly sorts: readonly ({
                            readonly id: string;
                            readonly title: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly viewToken: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly recordHiddenLikeFeedback: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly senderId: string;
                    readonly correct: boolean;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getLikeLimit: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly freeSuperlikeExpiration: string;
                        readonly freeSuperlikesLeft: number;
                        readonly likesLeft: number;
                        readonly skipUndosLeft: number;
                        readonly snoozesLeft: number;
                        readonly superlikesLeft: number;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly consumeSkipUndo: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    /** @constant */
                    readonly skipUndos: 1;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly freeSuperlikeExpiration: string;
                        readonly freeSuperlikesLeft: number;
                        readonly likesLeft: number;
                        readonly skipUndosLeft: number;
                        readonly snoozesLeft: number;
                        readonly superlikesLeft: number;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getLoginConfig: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly auth: {
                            readonly signIn: {
                                readonly methods: readonly ({
                                    readonly detail: string;
                                    readonly name: string;
                                } & {
                                    readonly [key: string]: unknown;
                                })[];
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly signUp: {
                                readonly methods: readonly ({
                                    readonly detail: string;
                                    readonly name: string;
                                } & {
                                    readonly [key: string]: unknown;
                                })[];
                            } & {
                                readonly [key: string]: unknown;
                            };
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly treatments: readonly string[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly submitHarmfulMessageReview: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly messageSenderID: string;
                    readonly messageID: string;
                    readonly action: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly muted: boolean;
                        readonly muteValidForDays?: number | null;
                    };
                };
            };
        };
    };
    readonly unmuteHarmfulMessageReviews: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native Android declaration returns Unit. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getVoiceNoteTranscripts: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly subjectID: string;
                    readonly cdnIDs: readonly string[];
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly transcripts: readonly {
                            readonly cdnID: string;
                            readonly transcript?: string | null;
                            readonly languageCode?: string | null;
                            readonly failureReason?: string | null;
                        }[];
                    };
                };
            };
        };
    };
    readonly postMetricAnalyticsV1: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly events: readonly {
                        readonly appLifecycleEvent?: {
                            readonly appBootType?: string;
                            readonly appState: string;
                        };
                        readonly deviceContext: {
                            readonly appIdentifier: string;
                            readonly appVersion: string;
                            readonly deviceId: string;
                            readonly deviceType: string;
                            readonly language: string;
                            readonly platform: string;
                        };
                        readonly eventId: string;
                        readonly eventTs: string;
                        readonly eventTz: string;
                        readonly locationContexts?: readonly {
                            readonly instanceId: string;
                            readonly name: string;
                        }[];
                        readonly referrerEventId?: string;
                        readonly subjectId?: string;
                        readonly uIEvent?: {
                            readonly actionType: string;
                            readonly uIElement: {
                                readonly contentContext?: {
                                    readonly contentId: string;
                                    readonly contentType: string;
                                };
                                readonly hierarchyContext?: {
                                    readonly linearPosition?: {
                                        readonly position?: number;
                                    };
                                    readonly parentInstanceId: string;
                                };
                                readonly instanceId: string;
                                readonly listItem?: {
                                    readonly accessoryType: string;
                                };
                                readonly name: string;
                                readonly pillButton?: {
                                    readonly color: string;
                                    readonly text: string;
                                };
                                readonly rangeSlider?: {
                                    readonly maxValue: number;
                                    readonly minValue: number;
                                };
                                readonly screen?: {
                                    readonly presentationStyle: string;
                                };
                                readonly scrollContainer?: {
                                    readonly direction: string;
                                };
                                readonly type: string;
                                readonly value?: string;
                            };
                        };
                        readonly userContext: {
                            readonly country: string;
                            readonly isOnboarded: boolean;
                            readonly isSubscriber: boolean;
                            readonly metroArea?: string;
                            readonly sessionId: string;
                        };
                        readonly userId: string;
                    }[];
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 202. */
            readonly 202: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postMetricV2: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": readonly {
                    readonly data: {
                        readonly [key: string]: unknown;
                    };
                    readonly eventType: string;
                    readonly id: string;
                    readonly referrerId?: string;
                    readonly sessionId?: string;
                    readonly subjectId?: string;
                    readonly ts: string;
                }[];
            };
        };
        readonly responses: {
            /** @description Observed HTTP 202. */
            readonly 202: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postMetricV3Noauth: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": readonly {
                    readonly data: {
                        readonly error?: string;
                        readonly phoneCarrier?: string;
                        readonly phoneNumber?: string;
                        readonly provider?: string;
                    };
                    readonly eventType: string;
                    readonly id: string;
                    readonly ts: string;
                }[];
            };
        };
        readonly responses: {
            /** @description Observed HTTP 204. */
            readonly 204: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getNotificationV1Inbox: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly notifications: readonly unknown[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getNotificationSettings: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly notification_settings: {
                            readonly email: {
                                readonly announcements: boolean;
                                readonly likes: boolean;
                                readonly matches: boolean;
                                readonly messages: boolean;
                                readonly promotions: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly push: {
                                readonly announcements: boolean;
                                readonly likes: boolean;
                                readonly matches: boolean;
                                readonly messages: boolean;
                                readonly promotions: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly registerPushToken: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly push_token: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly setChatNotificationSettings: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly senderId: string;
                    readonly enabled: boolean;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getNotificationV1SettingsChats: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly chatSettings: readonly unknown[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly recordTemplatedNotificationInteraction: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly notificationID: string;
                    readonly clientEventTs: string;
                    readonly interactionEvent: {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getOffersEligible: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postOffersV2Eligible: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly discountReason: readonly string[];
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": readonly unknown[];
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly updateOrbitConfiguration: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly configuration: readonly {
                        readonly kind: string;
                        readonly value?: string | null;
                        readonly isUsed?: boolean | null;
                        readonly config?: {
                            readonly localSpot?: {
                                readonly category: string;
                            } | null;
                        } | null;
                    }[];
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly configuration: readonly {
                            readonly kind: string;
                            readonly value?: string | null;
                            readonly isUsed: boolean;
                            readonly config?: {
                                readonly localSpot?: {
                                    readonly category: string;
                                } | null;
                            } | null;
                        }[];
                    };
                };
            };
        };
    };
    readonly requestOrbitDrop: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly status: string;
                        readonly dropId: string;
                        readonly expiresAt: string;
                        readonly viewToken?: string | null;
                        readonly revealedUserId?: string | null;
                        readonly candidates: readonly {
                            readonly userId: string;
                            readonly ratingToken: string;
                            readonly source: Record<string, never>;
                            readonly content?: Record<string, never> | null;
                        }[];
                        readonly configuration: readonly {
                            readonly kind: string;
                            readonly value?: string | null;
                            readonly isUsed: boolean;
                            readonly config?: {
                                readonly localSpot?: {
                                    readonly category: string;
                                } | null;
                            } | null;
                        }[];
                    };
                };
            };
        };
    };
    readonly postPreferenceV2PoolHealth: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getSelfPreferences: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly children: readonly number[];
                        readonly datingIntentions: readonly number[];
                        readonly dealbreakers: {
                            readonly children: boolean;
                            readonly datingIntentions: boolean;
                            readonly drinking: boolean;
                            readonly drugs: boolean;
                            readonly educationAttained: boolean;
                            readonly ethnicities: boolean;
                            readonly familyPlans: boolean;
                            readonly genderedAge: {
                                readonly 0: boolean;
                                readonly 1: boolean;
                                readonly 3: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly genderedHeight: {
                                readonly 0: boolean;
                                readonly 1: boolean;
                                readonly 3: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly marijuana: boolean;
                            readonly maxDistance: boolean;
                            readonly politics: boolean;
                            readonly relationshipTypes: boolean;
                            readonly religions: boolean;
                            readonly smoking: boolean;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly distanceFilterType: number;
                        readonly drinking: readonly number[];
                        readonly drugs: readonly number[];
                        readonly educationAttained: readonly number[];
                        readonly ethnicities: readonly number[];
                        readonly familyPlans: readonly number[];
                        readonly genderedAgeRanges: {
                            readonly 0: {
                                readonly max: number;
                                readonly min: number;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly 1: {
                                readonly max: number;
                                readonly min: number;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly 3: {
                                readonly max: number;
                                readonly min: number;
                            } & {
                                readonly [key: string]: unknown;
                            };
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly genderedHeightRanges: {
                            readonly 0: {
                                readonly max: number;
                                readonly min: number;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly 1: {
                                readonly max: number;
                                readonly min: number;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly 3: {
                                readonly max: number;
                                readonly min: number;
                            } & {
                                readonly [key: string]: unknown;
                            };
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly genderPreferenceId: number;
                        readonly genderPreferences: readonly number[];
                        readonly marijuana: readonly number[];
                        readonly maxDistance: number;
                        readonly politics: readonly number[];
                        readonly relationshipTypes: readonly number[];
                        readonly religions: readonly number[];
                        readonly smoking: readonly number[];
                        readonly updated: string;
                        readonly ageRange?: components["schemas"]["RangeDetails"] | null;
                        readonly heightRange?: components["schemas"]["RangeDetails"] | null;
                        readonly distancePolygon?: readonly (readonly number[])[] | null;
                        readonly selfieVerifiedV2?: number | null;
                        readonly userId?: string | null;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly updateSelfPreferences: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": components["schemas"]["PreferencesUpdateRequest"];
            };
        };
        readonly responses: {
            /** @description Observed HTTP 202. */
            readonly 202: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly genderPreferenceId: number;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly presenceConnect: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/grpc": string;
            };
        };
        readonly responses: {
            /** @description HTTP status. gRPC status and trailers determine RPC success. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/grpc": string;
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getMissingProfileBasics: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly soloFacePhoto: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getProfilestateProfile: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly percentComplete: number;
                        readonly requirements: {
                            readonly photoCount: number;
                            readonly textAnswerCount: number;
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly listPrompts: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly preferences: {
                        readonly children: readonly number[];
                        readonly datingIntentions: readonly number[];
                        readonly dealbreakers: {
                            readonly children: boolean;
                            readonly datingIntentions: boolean;
                            readonly drinking: boolean;
                            readonly drugs: boolean;
                            readonly educationAttained: boolean;
                            readonly ethnicities: boolean;
                            readonly familyPlans: boolean;
                            readonly genderedAge: {
                                readonly 1: boolean;
                            };
                            readonly genderedHeight: {
                                readonly 1: boolean;
                            };
                            readonly marijuana: boolean;
                            readonly maxDistance: boolean;
                            readonly politics: boolean;
                            readonly priorityOrder: readonly unknown[];
                            readonly relationshipTypes: boolean;
                            readonly religions: boolean;
                            readonly selfieVerified: boolean;
                            readonly smoking: boolean;
                        };
                        readonly distanceFilterType: number;
                        readonly drinking: readonly number[];
                        readonly drugs: readonly number[];
                        readonly educationAttained: readonly number[];
                        readonly ethnicities: readonly number[];
                        readonly familyPlans: readonly number[];
                        readonly genderedAgeRanges: {
                            readonly 1: {
                                readonly max: number;
                                readonly min: number;
                            };
                        };
                        readonly genderedHeightRanges: {
                            readonly 1: {
                                readonly max: number;
                                readonly min: number;
                            };
                        };
                        readonly genderPreferences: readonly number[];
                        readonly marijuana: readonly number[];
                        readonly maxDistance: number;
                        readonly politics: readonly number[];
                        readonly relationshipTypes: readonly number[];
                        readonly religions: readonly number[];
                        readonly smoking: readonly number[];
                    };
                    readonly profile: {
                        readonly age: number;
                        readonly birthday: string;
                        readonly children: number;
                        readonly content: {
                            readonly endorsements: readonly {
                                readonly boundingBox: {
                                    readonly bottomRight: {
                                        readonly x: number;
                                        readonly y: number;
                                    };
                                    readonly topLeft: {
                                        readonly x: number;
                                        readonly y: number;
                                    };
                                };
                                readonly cdnId: string;
                                readonly cdnUrl: string;
                                readonly contentId: string;
                                readonly contentType: number;
                                readonly createdAt: string;
                                readonly endorserName: string;
                                readonly height: number;
                                readonly promptId: string;
                                readonly relationship: string;
                                readonly status: number;
                                readonly width: number;
                            }[];
                        };
                        readonly datingIntention: number;
                        readonly datingIntentionText: string;
                        readonly didJustJoin: boolean;
                        readonly drinking: number;
                        readonly educationAttained: number;
                        readonly educations: readonly string[];
                        readonly ethnicities: readonly number[];
                        readonly ethnicitiesText: string;
                        readonly familyPlans: number;
                        readonly firstName: string;
                        readonly genderIdentityId: number;
                        readonly height: number;
                        readonly hometown: string;
                        readonly jobTitle: string;
                        readonly languagesSpoken: readonly unknown[];
                        readonly lastName: string;
                        readonly location: {
                            readonly name: string;
                        };
                        readonly matchNote: string;
                        readonly pets: readonly unknown[];
                        readonly politics: number;
                        readonly pronouns: readonly unknown[];
                        readonly relationshipTypes: readonly number[];
                        readonly relationshipTypesText: string;
                        readonly religions: readonly number[];
                        readonly screenshotProtected: boolean;
                        readonly selfieVerified: boolean;
                        readonly sexualOrientations: readonly number[];
                        readonly smoking: number;
                        readonly userId: string;
                        readonly works: readonly string[];
                    };
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly categories: readonly ({
                            readonly isNew: boolean;
                            readonly isVisible: boolean;
                            readonly name: string;
                            readonly slug: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly prompts: readonly ({
                            readonly categories: readonly string[];
                            readonly contentTypes: readonly string[];
                            readonly id: string;
                            readonly isNew: boolean;
                            readonly isSelectable: boolean;
                            readonly placeholder: string;
                            readonly prompt: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly removeMatch: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    /** Format: date-time */
                    readonly created: string;
                    /** @constant */
                    readonly origin: "connection";
                    /** @constant */
                    readonly rating: "block";
                    readonly ratingId: string;
                    /** @constant */
                    readonly secondChanceEligible: true;
                    readonly sessionId: string;
                    readonly subjectId: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly limit: components["schemas"]["RatingLimit"];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly rateOrSkipUser: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly content?: {
                        readonly comment?: string;
                        readonly photo?: {
                            readonly boundingBox: {
                                readonly bottomRight: {
                                    readonly x: number;
                                    readonly y: number;
                                };
                                readonly topLeft: {
                                    readonly x: number;
                                    readonly y: number;
                                };
                            };
                            readonly caption?: string;
                            readonly cdnId: string;
                            readonly contentId: string;
                            readonly promptId?: string;
                            readonly selfieVerified: boolean;
                            readonly url: string;
                        };
                        readonly prompt?: {
                            readonly answer: string;
                            readonly contentId: string;
                            readonly question: string;
                        };
                        readonly video?: {
                            readonly boundingBox: {
                                readonly bottomRight: {
                                    readonly x: number;
                                    readonly y: number;
                                };
                                readonly topLeft: {
                                    readonly x: number;
                                    readonly y: number;
                                };
                            };
                            readonly cdnId: string;
                            readonly contentId: string;
                            readonly promptId: string;
                            readonly selfieVerified: boolean;
                            readonly thumbnail: string;
                            readonly url: string;
                        };
                    };
                    readonly created: string;
                    readonly hasPairing: boolean;
                    readonly hcmRunId?: string;
                    readonly initiatedWith?: string;
                    readonly origin: string;
                    readonly rating: string;
                    readonly ratingId: string;
                    readonly ratingToken: string;
                    readonly sessionId: string;
                    readonly subjectId: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly limit: components["schemas"]["RatingLimit"];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly respondToRate: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly created: string;
                    readonly initiatedWith: string;
                    readonly origin: string;
                    readonly rating: string;
                    readonly ratingId: string;
                    readonly sessionId: string;
                    readonly sortType: string;
                    readonly subjectId: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly limit: components["schemas"]["RatingLimit"];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getRecommendations: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: {
                readonly "If-None-Match"?: string;
            };
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly activeToday: boolean;
                    readonly filterCircleMembers: boolean;
                    readonly newHere: boolean;
                    readonly playerId: string;
                    readonly genderPrefId?: number;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly activePills: readonly ({
                            readonly displayOrder: number;
                            readonly id: string;
                            readonly permission: string;
                            readonly pillType: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly cacheControl: null;
                        readonly feeds: readonly ({
                            readonly id: number;
                            readonly origin: string;
                            readonly permission: string;
                            readonly preview: null;
                            readonly subjects: readonly ({
                                readonly enhancements: null;
                                readonly pairing: null | ({
                                    readonly sender: {
                                        readonly name: string;
                                        readonly unused1: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly unused1: string;
                                    readonly unused2: string;
                                    readonly unused3: {
                                        readonly unused1: string;
                                        readonly unused2: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly unused4: string;
                                } & {
                                    readonly [key: string]: unknown;
                                });
                                readonly ratingToken: string;
                                readonly recId: string;
                                readonly subjectId: string;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly viewToken: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Observed HTTP 304. */
            readonly 304: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getReportConfig: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly allNodes: readonly ({
                            readonly action?: string;
                            readonly destinations?: readonly number[];
                            readonly id: number;
                            readonly interstitial?: {
                                readonly acknowledge: string;
                                readonly id: string;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly minCharCount: number;
                            readonly title: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly removeRoots: readonly number[];
                        readonly reportRoots: readonly number[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getReviewRequest: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly triggerChance: number;
                        readonly triggerEvent: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getSelfieverification: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly modifiedAt: string;
                        readonly rejectionReason: string;
                        readonly status: string;
                        readonly submittedAt: string;
                        readonly validatedContent: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly submitSelfieVerificationConsent: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly source: string;
                    readonly granted_consents?: readonly string[] | null;
                    readonly disclaimer_version?: string | null;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly id: number;
                        readonly expiresAt: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getSelfieVerificationDisclaimer: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly disclaimer_version?: string | null;
                        readonly content?: readonly ({
                            readonly type: string;
                            readonly content: string;
                            readonly id?: string | null;
                            readonly content_annotation?: readonly ({
                                readonly text: string;
                                readonly action: {
                                    readonly type: string;
                                    readonly value: string;
                                } & {
                                    readonly [key: string]: unknown;
                                };
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly is_selected?: boolean;
                            readonly description?: ({
                                readonly content: string;
                                readonly content_annotation?: readonly ({
                                    readonly text: string;
                                    readonly action: {
                                        readonly type: string;
                                        readonly value: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                })[];
                            } & {
                                readonly [key: string]: unknown;
                            }) | null;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly footer?: readonly ({
                            readonly type: string;
                            readonly content: string;
                            readonly id?: string | null;
                            readonly content_annotation?: readonly ({
                                readonly text: string;
                                readonly action: {
                                    readonly type: string;
                                    readonly value: string;
                                } & {
                                    readonly [key: string]: unknown;
                                };
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly is_selected?: boolean;
                            readonly description?: ({
                                readonly content: string;
                                readonly content_annotation?: readonly ({
                                    readonly text: string;
                                    readonly action: {
                                        readonly type: string;
                                        readonly value: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                })[];
                            } & {
                                readonly [key: string]: unknown;
                            }) | null;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getSelfieverificationEligibility: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly minVerifiedPhotos: number;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getFaceTecDeviceKey: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly deviceKeyId: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly submitSelfieLivenessCheck: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly consentID: number;
                    readonly requestBlob: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly responseBlob: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly submitSelfieVerificationScan: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly consentID: number;
                    readonly requestBlob: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly responseBlob: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getCuratedDiscover: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: {
                readonly "If-None-Match"?: string;
            };
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Reuse the response validated by its ETag. */
            readonly 304: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly status: string;
                        readonly recs?: readonly ({
                            readonly subjectId: string;
                            readonly ratingToken: string;
                            readonly content?: {
                                readonly [key: string]: unknown;
                            } | null;
                        } & {
                            readonly [key: string]: unknown;
                        })[] | null;
                        readonly expiration?: string | null;
                        readonly viewToken?: string | null;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getStandouts: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: {
                readonly ETag?: string;
            };
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly expiration: string;
                        readonly standouts: readonly ({
                            readonly content: {
                                readonly photo: {
                                    readonly contentId: string;
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly prompt: {
                                    readonly contentId: string;
                                } & {
                                    readonly [key: string]: unknown;
                                };
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly ratingToken: string;
                            readonly subjectId: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly status: string;
                        readonly viewToken: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Observed HTTP 304. */
            readonly 304: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getAppealNoticeCopy: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly pages: {
                            readonly banGate: string;
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getStatementRemovedcontent: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly content: {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly acknowledgeRemovedContent: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly acknowledgeRemovedContentBatch: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly contentIds: readonly string[];
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getStatementWarning: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getStoreBoost: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly remaining: number;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly activateBoost: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        /** Format: date-time */
                        readonly end: string;
                        readonly remaining: number;
                        /** Format: date-time */
                        readonly start: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getAccountInfo: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly account: {
                            readonly previousAlcPriorityLikePurchaser: boolean;
                            readonly previousBoostPurchaser: boolean;
                            readonly previousDayPassPurchaser: boolean;
                            readonly previousSubscriber: boolean;
                            readonly previousSuperboostPurchaser: boolean;
                            readonly previousSuperlikePurchaser: boolean;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly subscription: {
                            readonly autoRenew: boolean;
                            readonly billingCycleStart: string;
                            readonly end: string;
                            readonly name: string;
                            readonly provider: number;
                            readonly start: string;
                            readonly tier: number;
                            readonly units: number;
                            readonly unitType: string;
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postStoreV2Subscription: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly transactionID: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly membershipTier: number;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postStoreV6Product: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly storefrontRegion: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly consumables: {
                            readonly boost: readonly ({
                                readonly calloutText?: string;
                                readonly default?: boolean;
                                readonly providerDetails: {
                                    readonly apple: {
                                        readonly sku: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly savingsCopyFormat?: string;
                                readonly units: number;
                                readonly unitType: string;
                                readonly valid: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly superboost: readonly ({
                                readonly calloutText?: string;
                                readonly default?: boolean;
                                readonly providerDetails: {
                                    readonly apple: {
                                        readonly sku: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly savingsCopyFormat?: string;
                                readonly units: number;
                                readonly unitType: string;
                                readonly valid: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly superlike: readonly ({
                                readonly calloutText?: string;
                                readonly default?: boolean;
                                readonly providerDetails: {
                                    readonly apple: {
                                        readonly sku: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly savingsCopyFormat?: string;
                                readonly units: number;
                                readonly unitType: string;
                                readonly valid: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly metadata: {
                            readonly accountUUID: string;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly subscriptions: {
                            readonly one: readonly ({
                                readonly calloutText?: string;
                                readonly default?: boolean;
                                readonly providerDetails: {
                                    readonly apple: {
                                        readonly sku: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly savingsCopyFormat?: string;
                                readonly units: number;
                                readonly unitType: string;
                                readonly valid: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly tier1: readonly ({
                                readonly default?: boolean;
                                readonly new?: boolean;
                                readonly providerDetails: {
                                    readonly apple: {
                                        readonly sku: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly savingsCopyFormat?: string;
                                readonly units: number;
                                readonly unitType: string;
                                readonly valid: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                            readonly tier2: readonly ({
                                readonly default?: boolean;
                                readonly new?: boolean;
                                readonly providerDetails: {
                                    readonly apple: {
                                        readonly sku: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                };
                                readonly savingsCopyFormat?: string;
                                readonly units: number;
                                readonly unitType: string;
                                readonly valid: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            })[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getUserCircleProgress: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly criteria: readonly ({
                            readonly id: string;
                            readonly isCompleted: boolean;
                            readonly isRequired: boolean;
                            readonly progress?: number;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly isCurrentMember: boolean;
                        readonly isEligible: boolean;
                        readonly minRequired: number;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getUserConfig: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly circle: {
                            readonly strings: {
                                readonly criteria: {
                                    readonly date_confirmation: {
                                        readonly body: string;
                                        readonly title: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly intentional_browsing: {
                                        readonly body: string;
                                        readonly title: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly meaningful_chats: {
                                        readonly body: string;
                                        readonly title: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly profile_refresh: {
                                        readonly body: string;
                                        readonly title: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly responsive_to_likes: {
                                        readonly body: string;
                                        readonly title: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly selfie_verification: {
                                        readonly body: string;
                                        readonly title: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                    readonly thoughtful_likes: {
                                        readonly body: string;
                                        readonly title: string;
                                    } & {
                                        readonly [key: string]: unknown;
                                    };
                                } & {
                                    readonly [key: string]: unknown;
                                };
                            } & {
                                readonly [key: string]: unknown;
                            };
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly downloadUserExport: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Complete response contract is unresolved. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly requestUserExport: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly type: string;
                };
            };
        };
        readonly responses: {
            /** @description Export status and optional delivery URL. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly status: string;
                        readonly deliverySignedUrl?: string | null;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getExportStatus: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly status: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly updateTimedPause: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly isPaused: boolean;
                    readonly pausedHours?: number;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly repeatProfiles: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly recordCuratedDiscoverFeedback: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly ratingToken: string;
                    readonly isYourType: boolean;
                    readonly subjectId: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly recordCuratedDiscoverBatchFeedback: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly viewToken: string;
                    readonly subjectId: string;
                    readonly isYourType: boolean;
                    readonly wrongTraits?: readonly string[];
                    readonly reasonCodes?: readonly number[];
                    readonly freeText?: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly updateProfileEmail: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly email: string;
                };
            };
        };
        readonly responses: {
            /** @description Email verification state. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly emailVerified: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getUserTraits: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Current identity and preference traits. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly identity: {
                            readonly user_defined: readonly string[];
                            readonly inferred: readonly string[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly preference: {
                            readonly user_defined: readonly string[];
                            readonly inferred: readonly string[];
                        } & {
                            readonly [key: string]: unknown;
                        };
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly updateIdentityTraits: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly user_defined_traits: readonly string[];
                    readonly new_deleted_traits: readonly string[];
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getTraitPreferenceOptOut: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Current opt-out setting. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly value: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly updateTraitPreferenceOptOut: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly value: boolean;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly updatePreferenceTraits: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly user_defined_traits: readonly string[];
                    readonly new_deleted_traits: readonly string[];
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getSelfProfile: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly circleOptIn: boolean;
                        readonly created: string;
                        readonly lastActiveOptIn: boolean;
                        readonly modified: string;
                        readonly paused: boolean;
                        readonly profile: {
                            readonly age: number;
                            readonly birthday: string;
                            readonly children: {
                                readonly value: number;
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly datingIntention: {
                                readonly value: number;
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly datingIntentionText: null | string;
                            readonly drinking: {
                                readonly value: number;
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly drugs: null | ({
                                readonly value?: number | null;
                                readonly visible?: boolean | null;
                            } & {
                                readonly [key: string]: unknown;
                            });
                            readonly educationAttained: number;
                            readonly educations: {
                                readonly value: readonly string[];
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly email: string;
                            readonly emailVerified: boolean;
                            readonly ethnicities: {
                                readonly value: readonly number[];
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly ethnicitiesText: string | null;
                            readonly familyPlans: {
                                readonly value: number;
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly firstCompletedDate: string;
                            readonly firstName: string;
                            readonly genderId: number;
                            readonly genderIdentity: string | null;
                            readonly genderIdentityId: {
                                readonly value: number;
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly height: number;
                            readonly hometown: {
                                readonly value: string;
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly jobTitle: {
                                readonly value: string;
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly languagesSpoken: null | ({
                                readonly value?: readonly number[] | null;
                                readonly visible?: boolean | null;
                            } & {
                                readonly [key: string]: unknown;
                            });
                            readonly lastName: string;
                            readonly location: {
                                readonly adminArea1Long: string;
                                readonly adminArea1Short: string;
                                readonly adminArea2: string;
                                readonly countryShort: string;
                                readonly latitude: number;
                                readonly longitude: number;
                                readonly metroArea: string;
                                readonly metroAreaV2: string;
                                readonly name: string;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly marijuana: null | ({
                                readonly value?: number | null;
                                readonly visible?: boolean | null;
                            } & {
                                readonly [key: string]: unknown;
                            });
                            readonly matchNote: string;
                            readonly pets: null | ({
                                readonly value?: readonly number[] | null;
                                readonly visible?: boolean | null;
                            } & {
                                readonly [key: string]: unknown;
                            });
                            readonly phone: string;
                            readonly politics: {
                                readonly value: number;
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly pronouns: null | ({
                                readonly value?: readonly number[] | null;
                                readonly visible?: boolean | null;
                            } & {
                                readonly [key: string]: unknown;
                            });
                            readonly relationshipTypeIds: {
                                readonly value: readonly number[];
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly relationshipTypesText: string | null;
                            readonly religions: {
                                readonly value: readonly number[];
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly selfieVerified: boolean;
                            readonly sexualOrientations: {
                                readonly value: readonly number[];
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly smoking: {
                                readonly value: number;
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly works: {
                                readonly value: string;
                                readonly visible: boolean;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly zodiac: null | ({
                                readonly value?: number | null;
                                readonly visible?: boolean | null;
                            } & {
                                readonly [key: string]: unknown;
                            });
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly registered: string;
                        readonly userId: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly updateSelfProfile: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": components["schemas"]["ProfileUpdateRequest"];
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getUserV3ChatInsightsOptOut: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: {
                readonly "If-None-Match"?: string;
            };
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly locked: boolean;
                        readonly opted_out: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Observed HTTP 304. */
            readonly 304: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly updateChatInsightsOptOut: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly opt_out: boolean;
                };
            };
        };
        readonly responses: {
            /** @description Native success with no decoded body. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getPublicProfiles: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly ids: readonly string[];
                    readonly viewToken: string;
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": readonly ({
                        readonly profile: {
                            readonly age: number;
                            readonly children?: number;
                            readonly circleMember?: boolean;
                            readonly datingIntention?: number;
                            readonly datingIntentionText?: string;
                            readonly didjustJoin?: boolean;
                            readonly drinking?: number;
                            readonly drugs?: number;
                            readonly educations?: readonly string[];
                            readonly ethnicities?: readonly number[];
                            readonly ethnicitiesText?: string;
                            readonly familyPlans?: number;
                            readonly firstName: string;
                            readonly genderIdentityId?: number;
                            readonly height: number;
                            readonly hometown?: string;
                            readonly jobTitle?: string;
                            readonly languagesSpoken?: readonly number[];
                            readonly lastActiveStatusId?: number;
                            readonly lastName: string;
                            readonly location: {
                                readonly name: string;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly marijuana?: number;
                            readonly pets?: readonly number[];
                            readonly politics?: number;
                            readonly pronouns?: readonly number[];
                            readonly relationshipTypeIds?: readonly number[];
                            readonly relationshipTypesText?: string;
                            readonly religions?: readonly number[];
                            readonly screenshotProtected: boolean;
                            readonly selfieVerified?: boolean;
                            readonly sexualOrientations?: readonly number[];
                            readonly smoking?: number;
                            readonly works?: string;
                            readonly zodiac?: number;
                            readonly educationAttained?: number | null;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly userId: string;
                    } & {
                        readonly [key: string]: unknown;
                    })[];
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getUserV3Relocationlimit: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly relocationsLeft: number;
                        readonly status: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postV1Logs: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postV1Metrics: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly postV1Personalized: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly interventions: readonly {
                        readonly entryPointOverrides: readonly unknown[];
                        readonly name: string;
                    }[];
                };
            };
        };
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly interventions: readonly ({
                            readonly name: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly submitVerificationConsent: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly type: string;
                };
            };
        };
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly id: string;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getPendingVerifications: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Native success response. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly pending: readonly ({
                            readonly requestId: string;
                            readonly type: string;
                            readonly reason: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
        };
    };
    readonly getVideoAsset: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: {
                readonly Range?: string;
            };
            readonly path: {
                readonly asset: string;
            };
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "image/webp": string;
                };
            };
            /** @description Observed HTTP 206. */
            readonly 206: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "audio/aac": string;
                    readonly "video/mp4": string;
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getWemetConfig: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly cards: readonly ({
                            readonly cardId: number;
                            readonly cardType: string;
                            readonly finePrint: string;
                            readonly heading?: string;
                            readonly isComplete?: boolean;
                            readonly isRoot?: boolean;
                            readonly leftButtonText: string;
                            readonly leftChild?: number;
                            readonly mainText: string;
                            readonly middleChild?: number;
                            readonly reportSubjectOpt: boolean;
                            readonly rightButtonText?: string;
                            readonly rightChild?: number;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly optedOut: boolean;
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly saveWeMetSurveyProgress: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody: {
            readonly content: {
                readonly "application/json": {
                    readonly subjectId: string;
                    readonly lastCardId: number;
                };
            };
        };
        readonly responses: {
            /** @description Native Android declaration returns Unit. */
            readonly "2XX": {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getWemetSurveystatus: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": {
                        readonly surveys: readonly unknown[];
                    } & {
                        readonly [key: string]: unknown;
                    };
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readonly getWhatworksV1Guides: {
        readonly parameters: {
            readonly query?: never;
            readonly header?: never;
            readonly path?: never;
            readonly cookie?: never;
        };
        readonly requestBody?: never;
        readonly responses: {
            /** @description Observed HTTP 200. */
            readonly 200: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content: {
                    readonly "application/json": readonly ({
                        readonly CTADestination: string;
                        readonly CTATitle: string;
                        readonly description: string;
                        readonly expandedTitle: string;
                        readonly id: string;
                        readonly image: {
                            readonly aspectRatio: number;
                            readonly imageUrl: string;
                        } & {
                            readonly [key: string]: unknown;
                        };
                        readonly imageUrl: string;
                        readonly position: number;
                        readonly subtitle: string;
                        readonly tips: readonly ({
                            readonly image: {
                                readonly aspectRatio: number;
                                readonly imageUrl: string;
                            } & {
                                readonly [key: string]: unknown;
                            };
                            readonly imageUrl: string;
                            readonly position: number;
                            readonly subtitle: string;
                            readonly title: string;
                        } & {
                            readonly [key: string]: unknown;
                        })[];
                        readonly title: string;
                    } & {
                        readonly [key: string]: unknown;
                    })[];
                };
            };
            /** @description Unexpected status. Inspect the actual response before taking another action. */
            readonly default: {
                headers: {
                    readonly [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
}
