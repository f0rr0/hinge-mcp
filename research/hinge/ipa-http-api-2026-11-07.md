# IPA HTTP evidence and Rust coverage — 7 November 2026

This is the HTTP appendix to the [focused implementation status](ipa-api-audit-2026-11-07.md). The supplied IPA identifies itself as **iOS 10.6.0/build 11691**. It is older than the Android 10.11.0 artifact and the recorded iOS traffic. Static evidence is kept separate from traffic and Rust implementation.

## What was recovered

- **187 retained `Networking.Endpoint` types** and **191 explicit method capabilities** from Swift protocol-conformance records. These are capabilities, not a count of calls observed at runtime. This is a different unit from Android's Retrofit declarations, despite the coincidentally equal 191 totals.
- **189 distinct route/prefix/error-name candidates**, including **161 route-like literals** after separating ambiguous one-component prefixes and SDK error names. Long C strings and short Swift strings embedded in ARM64 MOV instructions are both covered.
- **139 endpoint types** have a bounded code association with a route candidate. Full data flow is not claimed; each association retains constructor/caller/witness addresses for review.
- Every **42 documented Rust operation** is listed below. **37 HTTP operations** have an IPA literal/prefix; **1 HTTP operation** has none in this extraction. The four gRPC operations are audited separately.
- The Android backlog still contains **148 method/path pairs without a documented Rust operation**; **120** have a corresponding IPA literal/prefix. This is route corroboration across different versions, not proof that Android request bodies apply to iOS.

The [machine-readable catalogue](captures/ios-ipa-2026-11-07.http-api.json) contains every endpoint type, conformance offset, route candidate, code association, Rust comparison, Android backlog entry, and bundle URL-origin candidate. The [model appendix](ipa-models-2026-11-07.md) records recoverable field/type evidence; field names are not silently promoted to JSON contracts.

`cryptid` is zero for the main executable. The IPA's modified signature fails local verification, so this report identifies the supplied artifact by hash and does not assert that it is an unmodified official release. No app execution, server request, startup replay, message send, or account mutation was performed.

## Already implemented: each documented Rust operation

`typed` means an existing Rust helper. `internal_and_raw` and `raw_documentation_only` retain their narrower meaning. A literal/protocol match corroborates a route family. It does not certify request defaults, query construction, authorization, nested models, response transformations, or platform proof.

| Rust operation | Rust surface | IPA evidence | Android / original 04:14:14 HAR evidence |
| --- | --- | --- | --- |
| `POST /auth/device/validate` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 0 recorded iOS call(s) |
| `GET /auth/settings` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `POST /auth/sms/v2` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `POST /auth/sms/v2/initiate` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `GET /authz/permissions` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `POST /chat.v1.ChatService/CreateConversation` | `typed` | See [chat contracts](ipa-chat-contracts-2026-11-07.md) | Android schema + captured RPC; 1 recorded iOS call(s) |
| `POST /chat.v1.ChatService/ListConversations` | `typed` | See [chat contracts](ipa-chat-contracts-2026-11-07.md) | Android schema + captured RPC; 1 recorded iOS call(s) |
| `POST /chat.v1.ChatService/ListMessages` | `typed` | See [chat contracts](ipa-chat-contracts-2026-11-07.md) | Android schema + captured RPC; 8 recorded iOS call(s) |
| `POST /chat.v1.ChatService/SendMessage` | `typed` | See [chat contracts](ipa-chat-contracts-2026-11-07.md) | Android schema + captured RPC; 13 recorded iOS call(s) |
| `GET /connection/subject/{subjectId}` | `typed` | Dynamic prefix literal; method/body not established by this match | Android declaration; 0 recorded iOS call(s) |
| `GET /connection/v2` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `GET /connection/v2/matchnote/{subjectId}` | `typed` | Dynamic prefix literal; method/body not established by this match | Android declaration; 0 recorded iOS call(s) |
| `DELETE /content/v1` | `typed` | Path literal; method/body not established by this match | Android declaration; 0 recorded iOS call(s) |
| `POST /content/v1/answer/evaluate` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 0 recorded iOS call(s) |
| `PUT /content/v1/answers` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 0 recorded iOS call(s) |
| `POST /content/v1/prompt_poll` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 0 recorded iOS call(s) |
| `GET /content/v1/settings` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `PATCH /content/v1/settings` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 0 recorded iOS call(s) |
| `POST /content/v1/video_prompt` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 0 recorded iOS call(s) |
| `GET /content/v2` | `typed` | Path literal; method/body not established by this match | Android declaration; 2 recorded iOS call(s) |
| `POST /content/v2/public` | `typed` | Path literal; method/body not established by this match | Android declaration; 4 recorded iOS call(s) |
| `POST /flag/textreview` | `internal_and_raw` | Path literal; matching method capability + bounded code association | Android declaration; 0 recorded iOS call(s) |
| `POST /identity/install` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 0 recorded iOS call(s) |
| `GET /like/subject/{subjectId}` | `typed` | Dynamic prefix literal; method/body not established by this match | No retained Android declaration; 0 recorded iOS call(s) |
| `GET /like/v2` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `GET /likelimit` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `GET /login/config` | `typed` | Path literal; method/body not established by this match | Android declaration; 1 recorded iOS call(s) |
| `GET /notification/v1/settings` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `GET /preference/v2/selected` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `PATCH /preference/v2/selected` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 0 recorded iOS call(s) |
| `POST /prompts` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 2 recorded iOS call(s) |
| `POST /rate/v2/initiate` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `POST /rate/v2/respond` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 0 recorded iOS call(s) |
| `POST /rec/v2` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 2 recorded iOS call(s) |
| `GET /standouts/v3` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `GET /store/v2/account` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 2 recorded iOS call(s) |
| `GET /user/export/status` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 1 recorded iOS call(s) |
| `GET /user/repeat` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 0 recorded iOS call(s) |
| `GET /user/v2/traits` | `typed` | Not found; IPA retains `/user/v2/usertraits` instead | No retained Android declaration; 0 recorded iOS call(s) |
| `GET /user/v3` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 2 recorded iOS call(s) |
| `PATCH /user/v3` | `typed` | Path literal; matching method capability + bounded code association | Android declaration; 0 recorded iOS call(s) |
| `POST /user/v3/public` | `typed` | Path literal; method/body not established by this match | Android declaration; 4 recorded iOS call(s) |

Specific conclusions:

- `/like/subject` and `ApiCore.LikeEndpoint` supply iOS static evidence for the route family that the Android audit could not locate. The subject-ID augmentation, HTTP method, query/body, and response are not certified merely by that prefix.
- `/user/v2/traits` remains uncorroborated. The IPA also retains `ApiCore.UserTraitsEndpoint`, an explicit GET capability, and `/user/v2/usertraits`. No speculative Rust route replacement was made.
- `POST /identity/install` is a typed conditional registration flow: fresh clients register immediately before OTP; known installations skip it. The [later reinstall HAR](ios-reinstall-capture-2026-11-06.md) supplies direct traffic evidence beyond the original HAR counts in this table. `POST /flag/textreview` remains an internal/raw facility. Generic arbitrary-path access does not count as implementing the remaining app APIs.
- SMS initiation body construction explicitly uses `deviceId` and `phoneNumber`; the inspected dictionary is allocated with two entries. The SMS verification routine builds `deviceId`, `installId`, `phoneNumber`, `otp` with four entries; separate sign-in and linked/action branches retain different method tags, consistent with the endpoint's POST and PUT capabilities. The recommendation caller builds `activeToday`, `filterCircleMembers`, `newHere`, `playerId` and conditionally `genderPrefId`, then handles `If-None-Match`. Exact reviewed instruction ranges are retained in the JSON observations. Other optional/configuration branches still require their own evidence.
- The older IPA contains legacy chat HTTP and Sendbird integration alongside the newer native stack. Its retention does not justify restoring the removed Rust Sendbird client or making `/message/authenticate` part of every startup.

## Remaining work: retained app endpoint capabilities

This exhaustive static-type table records method-specific protocol conformances and code-associated path candidates. `Not resolved` means the extractor did not establish a route association for that nominal type, not that no route exists. An endpoint with no method-specific protocol can still use generic builders with explicit parameters; `not recovered` is not an unsupported-method claim. Paths marked by code association must be reviewed with the recorded addresses before treating every method/path combination as an exact contract. Retained fake-auth/admin/testing endpoint types do not establish production availability. The current Rust association column identifies overlap with documented operations only; it is not a parity pass.

| Retained endpoint type (`ApiCore.`) | Explicit capabilities | Code-associated path candidate(s) | Documented Rust route overlap |
| --- | --- | --- | --- |
| `AnalyticsEndpoint` | POST | `/metric/analytics/v1` | Not automatically established |
| `AttestationAssertEndpoint` | POST | `/attestation/v1/ios/assert` | Not automatically established |
| `AttestationAttestEndpoint` | POST | `/attestation/v1/ios/attest` | Not automatically established |
| `AttestationChallengeEndpoint` | POST | `/attestation/v1/challenge` | Not automatically established |
| `AuthAppleEndpoint` | DELETE, PUT | `/auth/apple` | Not automatically established |
| `AuthAppleNoAuthEndpoint` | POST | `/auth/apple` | Not automatically established |
| `AuthConflictEndpoint` | POST | `/auth/conflict` | Not automatically established |
| `AuthDevAdminEndpoint` | POST | `/auth/devadmin` | Not automatically established |
| `AuthDeviceValidationEndpoint` | POST | `/auth/device/validate` | Existing documented route; inspect subset |
| `AuthGoogleEndpoint` | DELETE, PUT | `/auth/google` | Not automatically established |
| `AuthGoogleNoAuthEndpoint` | POST | `/auth/google` | Not automatically established |
| `AuthLogoutEndpoint` | GET | `/auth/logout` | Not automatically established |
| `AuthLookupEndpoint` | POST | `/auth/lookup` | Not automatically established |
| `AuthRefreshEndpoint` | GET | `/auth/refresh` | Not automatically established |
| `AuthSettingsEndpoint` | GET | `/auth/settings` | Existing documented route; inspect subset |
| `AuthSmsEndpoint` | POST, PUT | `/auth/sms` | Not automatically established |
| `AuthSmsV2Endpoint` | POST, PUT | `/auth/sms/v2` | Existing documented route; inspect subset |
| `BanAppealEndpoint` | GET, POST | `/appeal` | Not automatically established |
| `BasicsFlowEndpoint` | POST | `/flow/basics` | Not automatically established |
| `BlockedContactsEndpoint` | GET, POST | Not resolved | Not automatically established |
| `BlockingConsentsEndpoint` | GET, POST | `/consent/user/blocking` | Not automatically established |
| `BoostActivateEndpoint` | POST | `/store/boost/activate` | Not automatically established |
| `BoostCountEndpoint` | GET | `/store/boost` | Not automatically established |
| `BoostCurrentEndpoint` | GET | Not resolved | Not automatically established |
| `BoostSummaryEndpoint` | Not recovered | Not resolved | Not automatically established |
| `CdnSecureUrlEndpoint` | POST | `/cdn/v1/token/connection-asset-url` | Not automatically established |
| `CdnTokenEndpoint` | POST | `/cdn/token` | Not automatically established |
| `ChatAuthEndpoint` | POST | `/message/authenticate` | Not automatically established |
| `ChatMessageEndpoint` | POST | `/message/send` | Not automatically established |
| `ChatMessageHarmfulReviewEndpoint` | POST | `/message/harmfulreview` | Not automatically established |
| `ChatMessageHarmfulReviewUnmuteEndpoint` | POST | `/message/v2/harmfulreview/unmute` | Not automatically established |
| `ChatMessageHarmfulReviewV2Endpoint` | POST | `/message/v2/harmfulreview` | Not automatically established |
| `ChatNotificationSettingsEndpoint` | POST | `/notification/v1/settings/chat` | Not automatically established |
| `ChatVoiceNoteTranscribeEndpoint` | POST, PUT | `/message/voicenote/transcription` | Not automatically established |
| `ChatsNotificationSettingsEndpoint` | GET | `/notification/v1/settings/chats` | Not automatically established |
| `CircleStatusEndpoint` | GET | `/user/circle/progress` | Not automatically established |
| `ClearHiddenConnectionsEndpoint` | POST | Not resolved | Not automatically established |
| `CompatibilityEndpoint` | Not recovered | Not resolved | Not automatically established |
| `ConfigsEndpoint` | Not recovered | Not resolved | Not automatically established |
| `ConnectionEndpoint` | Not recovered | `/connection/subject` | Existing documented route; inspect subset |
| `ConnectionLaneNudgeViewEndpoint` | POST | `/connection/lanenudge/view` | Not automatically established |
| `ConnectionMatchNoteEndpoint` | Not recovered | `/connection/v2/matchnote` | Existing documented route; inspect subset |
| `ConnectionUnmatchRemoveEndpoint` | POST | `/connection/unmatchreporting/remove` | Not automatically established |
| `ConnectionsUnmatchedEndpoint` | Not recovered | Not resolved | Not automatically established |
| `ConnectionsV1Endpoint` | GET | Not resolved | Not automatically established |
| `ConnectionsV2Endpoint` | GET | `/connection/v2` | Existing documented route; inspect subset |
| `ContentAnswersEndpoint` | PUT | `/content/v1/answers` | Existing documented route; inspect subset |
| `ContentDateIdeaEndpoint` | POST | `/content/v1/date_idea` | Not automatically established |
| `ContentEndorsementEndpoint` | PUT | `/content/v1/endorsements` | Not automatically established |
| `ContentEphemeralAnswerEndpoint` | POST | `/content/v1/ephemeral_answer` | Not automatically established |
| `ContentMediaEndpoint` | PUT | `/content/v1/photos` | Not automatically established |
| `ContentPromptPollEndpoint` | POST | `/content/v1/prompt_poll` | Existing documented route; inspect subset |
| `ContentSettingsEndpoint` | GET, PATCH | `/content/v1/settings` | Existing documented route; inspect subset |
| `ContentVideoPromptEndpoint` | POST | `/content/v1/video_prompt` | Existing documented route; inspect subset |
| `ConvoTipsV1Endpoint` | Not recovered | Not resolved | Not automatically established |
| `CookieConsentsGetEndpoint` | POST | `/consent/user/get` | Not automatically established |
| `CookieConsentsUpdateEndpoint` | POST | `/consent/user/update` | Not automatically established |
| `CreateCheckoutSessionEndpoint` | POST | Not resolved | Not automatically established |
| `CuratedDiscoverEndpoint` | GET | `/standouts/curateddiscover` | Not automatically established |
| `CuratedDiscoverFeedbackBatchEndpoint` | POST | `/user/v2/curateddiscover/feedback/batch` | Not automatically established |
| `CuratedDiscoverFeedbackEndpoint` | POST | `/user/v2/curateddiscover/feedback` | Not automatically established |
| `DataExportEndpoint` | GET, POST | `/user/export` | Not automatically established |
| `DataExportStatusEndpoint` | GET | `/user/export/status` | Existing documented route; inspect subset |
| `DeviceValidationResendEndpoint` | POST | `/codeval/device/resend` | Not automatically established |
| `DlpUserEndpoint` | PATCH | `/dlp/user` | Not automatically established |
| `EmailEndpoint` | PUT | `/user/v2/profile/email` | Not automatically established |
| `EmailValidateEndpoint` | POST | `/codeval/email/validate` | Not automatically established |
| `EmailValidationResendEndpoint` | POST | `/codeval/email/resend` | Not automatically established |
| `EndorsementGenerateLinkEndpoint` | POST | `/endorsement/link` | Not automatically established |
| `EnforcementEndpoint` | GET | `/statement/warning` | Not automatically established |
| `EphemeralPromptsEndpoint` | POST | Not resolved | Not automatically established |
| `FaceTecDeviceKeyEndpoint` | GET | `/selfieverification/facetec/devicekey` | Not automatically established |
| `FaceTecSessionTokenEndpoint` | GET | Not resolved | Not automatically established |
| `FakeAuthLoginEndpoint` | POST | `/fauthn/login` | Not automatically established |
| `FakeAuthRegisterEndpoint` | POST | `/fauthn/register` | Not automatically established |
| `FlagConfigEndpoint` | GET | `/flag/config` | Not automatically established |
| `FlowServiceEndpoint` | PATCH, POST | Not resolved | Not automatically established |
| `FreshStartEligibilityEndpoint` | GET | `/freshstart/eligible` | Not automatically established |
| `FreshStartEndpoint` | POST | `/freshstart` | Not automatically established |
| `HiddenLikeFeedbackEndpoint` | POST | `/like/v2/hidden/feedback` | Not automatically established |
| `HiddenWordsAddEndpoint` | POST | `/flag/hiddenword/add` | Not automatically established |
| `HiddenWordsEndpoint` | GET | `/flag/hiddenword` | Not automatically established |
| `HiddenWordsRemoveEndpoint` | POST | `/flag/hiddenword/remove` | Not automatically established |
| `HideConnectionEndpoint` | PUT | `/connection/hide` | Not automatically established |
| `IdVerificationLinkEndpoint` | GET, POST | `/idverification/link` | Not automatically established |
| `IdVerificationStatusEndpoint` | GET | `/idverification/status` | Not automatically established |
| `IdentityEndpoint` | DELETE | `/identity` | Not automatically established |
| `InstallEndpoint` | POST | `/identity/install` | Existing documented route; inspect subset |
| `LikeEndpoint` | Not recovered | `/like/subject` | Existing documented route; inspect subset |
| `LikeLimitConsumeEndpoint` | POST | `/likelimit/consume` | Not automatically established |
| `LikeLimitEndpoint` | GET | `/likelimit` | Existing documented route; inspect subset |
| `LikeMatchNoteEndpoint` | Not recovered | `/like/v2/matchnote` | Not automatically established |
| `LikesV2Endpoint` | GET | `/like/v2` | Existing documented route; inspect subset |
| `LinkedAccountsEndpoint` | Not recovered | Not resolved | Not automatically established |
| `LivenessVerificationSubmit` | POST | `/selfieverification/v2/liveness-check` | Not automatically established |
| `LoginConfigsEndpoint` | Not recovered | `/login/config` | Existing documented route; inspect subset |
| `MessageConsentsEndpoint` | GET, POST | `/consent/user/message` | Not automatically established |
| `MetricsEndpoint` | POST | `/metric/v2` | Not automatically established |
| `MissingBasicsEndpoint` | GET | `/profilestate/basics/missing` | Not automatically established |
| `NoAuthMetricsEndpoint` | POST | `/metric/v3/noauth` | Not automatically established |
| `NotificationSettingsEndpoint` | GET, POST | `/notification/v1/settings` | Existing documented route; inspect subset |
| `NudgeViewEndpoint` | POST | `/inappnotifications/v1/view` | Not automatically established |
| `NudgesInboxEndpoint` | Not recovered | Not resolved | Not automatically established |
| `NudgesInteractionEndpoint` | POST | `/notifications/v1/interaction` | Not automatically established |
| `NudgesViewsEndpoint` | GET | `/inappnotifications/v1/views` | Not automatically established |
| `OffersActivateEndpoint` | PUT | Not resolved | Not automatically established |
| `OffersClearViewedHistoryEndpoint` | POST | `/offers/clear-viewed-history` | Not automatically established |
| `OffersEligibilityEndpoint` | GET | `/offers/eligible` | Not automatically established |
| `OffersEligibilityV2Endpoint` | POST | Not resolved | Not automatically established |
| `OffersMakeEligibleEndpoint` | POST | `/offers/make-eligible` | Not automatically established |
| `OffersResetUserEndpoint` | POST | `/offers/reset-user` | Not automatically established |
| `OrbitConfigurationEndpoint` | GET, PATCH | `/orbit/configuration` | Not automatically established |
| `OrbitDropEndpoint` | POST | `/orbit/drop` | Not automatically established |
| `OrbitDropRevealEndpoint` | POST | `/orbit/drop/reveal` | Not automatically established |
| `OrbitOddsEndpoint` | GET | `/orbit/odds` | Not automatically established |
| `PaywallAccountEndpoint` | GET | `/store/v2/account` | Existing documented route; inspect subset |
| `PermissionsEndpoint` | GET | `/authz/permissions` | Existing documented route; inspect subset |
| `PersonalizedEndpoint` | POST | Not resolved | Not automatically established |
| `PhoneNumberExchangeEndpoint` | PATCH | `/connection/phonenumber` | Not automatically established |
| `PlaceSchoolEndpoint` | Not recovered | Not resolved | Not automatically established |
| `PlaceWorkEndpoint` | Not recovered | Not resolved | Not automatically established |
| `PlayerContentEndpoint` | Not recovered | Not resolved | Not automatically established |
| `PlayerContentV2Endpoint` | GET | Not resolved | Not automatically established |
| `PlayerV3Endpoint` | GET, PATCH | `/user/v3` | Existing documented route; inspect subset |
| `PoolHealthEndpoint` | GET | `/preferences/v2/pool-health` | Not automatically established |
| `PreferencesEndpoint` | Not recovered | Not resolved | Not automatically established |
| `ProductsUnifiedEndpoint` | POST | Not resolved | Not automatically established |
| `PromptFeedbackEndpoint` | POST | `/content/v1/answer/evaluate` | Existing documented route; inspect subset |
| `PromptsEndpoint` | POST | `/prompts` | Existing documented route; inspect subset |
| `RateEndpoint` | POST | Not resolved | Not automatically established |
| `RateInitiateV2Endpoint` | POST | `/rate/v2/initiate` | Existing documented route; inspect subset |
| `RateMatchEndpoint` | POST | `/rate/v1/match` | Not automatically established |
| `RateRespondV2Endpoint` | POST | `/rate/v2/respond` | Existing documented route; inspect subset |
| `RealImageUploadEndpoint` | POST | Not resolved | Not automatically established |
| `RealVideoUploadEndpoint` | POST | Not resolved | Not automatically established |
| `ReceiveLikesEndpoint` | POST | Not resolved | Not automatically established |
| `RecsEndpoint` | POST | `/rec/v2` | Existing documented route; inspect subset |
| `RecsRepeatEndpoint` | GET | `/user/repeat` | Existing documented route; inspect subset |
| `RelocationLimitEndpoint` | GET | `/user/v3/relocationlimit` | Not automatically established |
| `RemovedContentAcknowledgeBatchEndpoint` | POST | `/statement/removedcontent/acknowledge/batch` | Not automatically established |
| `RemovedContentAcknowledgeEndpoint` | POST | `/statement/removedcontent/acknowledge` | Not automatically established |
| `RemovedContentAppealEndpoint` | GET, POST | `/appeal/removedcontent` | Not automatically established |
| `RemovedContentEndpoint` | GET | `/statement/removedcontent` | Not automatically established |
| `ReportConfigEndpoint` | GET | Not resolved | Not automatically established |
| `ReportEndpoint` | POST | Not resolved | Not automatically established |
| `ResetOnboardingEndpoint` | POST | Not resolved | Not automatically established |
| `ResetRatingsEndpoint` | POST | Not resolved | Not automatically established |
| `ReverseGeocodeEndpoint` | Not recovered | Not resolved | Not automatically established |
| `ReviewRequestEndpoint` | GET, POST | Not resolved | Not automatically established |
| `SafetyCenterArticlesEndpoint` | GET | `/config/safetyarticles` | Not automatically established |
| `SelectedPreferencesEndpoint` | GET, PATCH | `/preference/v2/selected` | Existing documented route; inspect subset |
| `SelfieVerificationConsentEndpoint` | POST | `/selfieverification/consent` | Not automatically established |
| `SelfieVerificationDisclaimerEndpoint` | GET | `/selfieverification/consent/disclaimer` | Not automatically established |
| `SelfieVerificationEligibilityEndpoint` | GET | `/selfieverification/eligibility` | Not automatically established |
| `SelfieVerificationStatusEndpoint` | GET | `/selfieverification` | Not automatically established |
| `SelfieVerificationSubmit` | POST | `/selfieverification/v2/submit` | Not automatically established |
| `SetSplitTreatmentEndpoint` | POST | Not resolved | Not automatically established |
| `SignalEndpoint` | POST | Not resolved | Not automatically established |
| `SmsInitiateEndpoint` | POST | `/auth/sms/v2/initiate` | Existing documented route; inspect subset |
| `StandoutsV3Endpoint` | GET | `/standouts/v3` | Existing documented route; inspect subset |
| `StatementOfReasonEndpoint` | GET | `/statement/copy` | Not automatically established |
| `StoreAccountManagementEndpoint` | POST | Not resolved | Not automatically established |
| `TelemetryAuthEndpoint` | POST | Not resolved | Not automatically established |
| `TextReviewEndChatEndpoint` | POST | `/flag/textreview/endchat` | Not automatically established |
| `TextReviewEndpoint` | POST | `/flag/textreview` | Existing documented route; inspect subset |
| `TimedPauseEndpoint` | POST | `/user/pause` | Not automatically established |
| `TransactionVerifyConsumableEndpoint` | POST | Not resolved | Not automatically established |
| `TransactionVerifySubscriptionEndpoint` | POST | Not resolved | Not automatically established |
| `TspEndpoint` | GET | Not resolved | Not automatically established |
| `UnhideConnectionEndpoint` | PUT | `/connection/unhide` | Not automatically established |
| `UserConfigEndpoint` | GET | `/user/config` | Not automatically established |
| `UserContentV2Endpoint` | POST | Not resolved | Not automatically established |
| `UserFeedbackOnPromptsEndpoint` | POST | Not resolved | Not automatically established |
| `UserFlagSettingsEndpoint` | GET, PATCH | `/flag/settings` | Not automatically established |
| `UserProfileStateEndpoint` | GET | `/profilestate/profile` | Not automatically established |
| `UserProfilesV3Endpoint` | POST | Not resolved | Not automatically established |
| `UserTraitIdentityEndpoint` | PUT | `/user/v2/usertraits/identity` | Not automatically established |
| `UserTraitPreferenceEndpoint` | PUT | `/user/v2/usertraits/preference` | Not automatically established |
| `UserTraitsEndpoint` | GET | `/user/v2/usertraits` | Not automatically established |
| `UserTraitsOptOutEndpoint` | GET, POST | `/user/v2/usertraits/identity_preference_opt_out` | Not automatically established |
| `VerifyTransactionStatusEndpoint` | POST | Not resolved | Not automatically established |
| `WarningAcknowledgeEndpoint` | POST | Not resolved | Not automatically established |
| `WarningAppealEndpoint` | POST | Not resolved | Not automatically established |
| `WeMetConfigEndpoint` | GET | Not resolved | Not automatically established |
| `WeMetResponsesEndpoint` | GET | `/wemet/surveystatus` | Not automatically established |
| `WeMetSurveyEndpoint` | POST | `/wemet/survey` | Not automatically established |
| `WhatWorksGuidesEndpoint` | GET | `/whatworks/v1/guides` | Not automatically established |

### Additional route literals without an endpoint association

These remain documented evidence candidates. Their HTTP method/body and exact construction have not been assigned from spelling alone.

| Literal / possible dynamic prefix | Literal/code provenance |
| --- | --- |
| `/config/v3` | `0x101097790, 0x1010d0a98` |
| `/config/v3/preferences` | `0x25c4a30, 0x10109809c, 0x1010d4780` |
| `/configs` | `0x101129308` |
| `/connection/unmatchreporting/unmatches` | `0x25c4390, 0x10109781c, 0x1010d0f04` |
| `/content/v1` | `0x101098030, 0x1010d461c` |
| `/content/v1/tips` | `0x101097958, 0x1010d18f8` |
| `/content/v2` | `0x10109804c, 0x1010d4638` |
| `/content/v2/public` | `0x25c4d40, 0x1010984f8, 0x1010d61c0` |
| `/fauthn/linked-accounts` | `0x25c3fd0, 0x1010971bc, 0x101099634, 0x101e6d1ac` |
| `/notification/v1/inbox` | `0x25c48f0, 0x101097e54, 0x1010d3b88` |
| `/offers/activate` | `0x101097ea8, 0x1010d3ec4` |
| `/offers/v2/eligible` | `0x25c4950, 0x101097ef0, 0x1010d3f0c` |
| `/rate/v1/match/bulk` | `0x25c42e0, 0x101097758, 0x1010d0968` |
| `/selfieverification/facetec/session` | `0x25c46d0, 0x101097b58, 0x1010d2920` |
| `/statement/warning/acknowledge` | `0x25c4e30, 0x101098624, 0x1010d69b4` |
| `/statement/warning/appeal` | `0x25c4e50, 0x101098640, 0x1010d6ac8` |
| `/store/v1/checkout` | `0x25c4500, 0x1010979b4, 0x1010d1b44` |
| `/store/v1/customer/portal` | `0x25c4c80, 0x1010983dc, 0x1010d5ad8` |
| `/store/v1/transaction/status` | `0x25c4e10, 0x101098608, 0x1010d68a0` |
| `/store/v2/consumable` | `0x25c4ce0, 0x101098470, 0x1010d5e54` |
| `/store/v2/subscription` | `0x25c4d00, 0x10109848c, 0x1010d5f68` |
| `/store/v6/product` | `0x25c4a50, 0x1010980b8, 0x1010d4894` |
| `/user/v3/public` | `0x101098574, 0x1010d642c` |
| `/wemet/config` | `0x10109865c, 0x1010d6bdc` |

## Direct, dynamic, SDK and resource limits

The bundle string sweep covers **15 Mach-O members** (main executable, notification extension and bundled libraries/frameworks) and **468 total extracted files** for URL-origin candidates. The origin inventory includes documentation/example hosts, web links, telemetry, authentication, media and SDK strings. Origins alone are not API calls. Paths/query values are excluded from that inventory to avoid publishing embedded SDK identifiers or keys.

The Swift-type catalogue covers retained first-party endpoint abstractions, not every possible direct URLSession/SDK operation. Dynamic base URLs, feature flags, signed upload/download URLs, runtime paths, SDK internals, conditional payload dictionaries, extension-triggered work and server-directed flows can add behavior. The IPA is an older version and static retention does not establish current activation or server acceptance. The [Android catalogue](android-http-api-2026-11-06.md) supplies additional first-party and direct/native candidates without treating them as iOS facts.

## Reproduce

First run the shared Swift extractor documented in the [chat report](ipa-chat-contracts-2026-11-07.md) against the privately extracted `Hinge` executable. Then run:

```sh
rtk proxy python3 research/hinge/tools/extract_ios_http.py --self-test
rtk proxy python3 research/hinge/tools/extract_ios_http.py --binary /private/path/Hinge.app/Hinge --reflection /private/path/swift-fields.json --output research/hinge/captures/ios-ipa-2026-11-07.http-api.json --report research/hinge/ipa-http-api-2026-11-07.md
```

The extractor uses only Python's standard library. It hashes inputs, verifies a thin little-endian 64-bit Mach-O, refuses encrypted code, reads function starts, examines literal ARM64 ADRP/ADD and MOV-wide patterns, and joins existing public Android/Rust evidence. Its bounded pattern checks are not a general ARM64 emulator or complete Swift decompiler. Unresolved routes, dynamic payloads and possible associations are deliberately retained as limits.
