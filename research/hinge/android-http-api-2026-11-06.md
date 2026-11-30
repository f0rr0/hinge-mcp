# Android HTTP API inventory — 6 November 2026

This catalogue is extracted from the supplied Android 10.11.0 APK's DEX runtime annotations, not guessed from route strings. It records all recoverable Retrofit declarations and a separately labelled catalogue of direct request-builder and URL-literal candidates. No app code was executed and no Hinge request was sent.

## Coverage

- **191 HTTP declarations**, **184 distinct method/path pairs**, across **40 service interfaces**.
- **542 generated co.hinge JSON adapters** catalogued separately, with **1941 property entries**, plus **22 retained/referenced enum types**.
- **8 OkHttp builder construction sites**, **31 direct network primitive candidates**, and **51 DEX URL origins** are catalogued separately, not counted as additional app API operations.
- DEX annotation enumeration remains useful when a method failed Java decompilation. Generic Signature annotations recover Kotlin suspend response types; runtime annotations do not establish Kotlin nullability.
- Fixed route declarations do not prove a feature is enabled, an operation is always called, or a server still accepts it. Dynamic routing and native/obfuscated code may expose other calls.

The machine-readable [HTTP inventory](captures/android-2026-11-06.http-api.json) includes every declaration, parameter bindings, request/response types, encoding, source hashes, and uncertainty. The [JSON model catalogue](captures/android-2026-11-06.json-models.json) records generated adapter keys and type/nullability evidence. It is evidence, not a claim that every nested JSON shape is fully recovered.

## Client and origin bindings

All 40 service interfaces are linked through generated factories. Most use the authenticated REST client at prod-api.hingeaws.net. The pre-authentication client at that origin supplies jtf, z5i, and oh5; metrics frk uses prod-ue1-metrics.hingeprod.net. The media-upload and Google-geocoding interfaces have their own base paths. Exact factory references and client groups are recorded on every call. These bindings establish which client object is selected, not server-side account eligibility or feature rollout.

## Route catalogue

| Method | Path | Service/member | Request body | Response |
| --- | --- | --- | --- | --- |
| GET | `/appeal` | `te0.b` | `—` | `co.hinge.subsystem.login.banned.impl.data.GetAppealResponse` |
| POST | `/appeal` | `te0.c` | `co.hinge.subsystem.login.banned.impl.data.CreateAppealRequest` | `kotlin.Unit` |
| POST | `/appeal/removedcontent` | `u44.a` | `co.hinge.content_takedown.models.AppealRemovedContentRequest` | `kotlin.Unit` |
| POST | `/attestation/v1/android/verify` | `dm0.a` | `co.hinge.attestation.data.VerifyRequest` | `co.hinge.attestation.data.VerifyResponse` |
| POST | `/attestation/v1/challenge` | `dm0.b` | `—` | `co.hinge.attestation.data.ChallengeResponse` |
| POST | `/auth/conflict` | `jbh.n` | `co.hinge.domain.models.auth.ConflictDecision` | `co.hinge.domain.models.auth.NewAuthResponse` |
| POST | `/auth/device/validate` | `oh5.b` | `co.hinge.auth_verification.data.device.api.ValidateDeviceVerificationCodeRequest` | `co.hinge.domain.models.auth.NewAuthResponse` |
| DELETE | `/auth/google` | `jbh.p0` | `—` | `kotlin.Unit` |
| POST | `/auth/google` | `jtf.e` | `co.hinge.domain.models.auth.GoogleCredentials` | `co.hinge.domain.models.auth.NewAuthResponse` |
| PUT | `/auth/google` | `jbh.f0` | `co.hinge.domain.models.auth.AddGoogleCredentials` | `co.hinge.domain.models.auth.AddCredentialsResponse` |
| GET | `/auth/logout` | `jbh.b` | `—` | `qpg<kotlin.Unit>` |
| POST | `/auth/lookup` | `jtf.b` | `co.hinge.domain.models.auth.VerifyCredentials$Google` | `co.hinge.domain.models.auth.LookupResponse` |
| GET | `/auth/refresh` | `jbh.e0` | `—` | `co.hinge.domain.models.auth.NewAuthResponse` |
| GET | `/auth/settings` | `us0.a` | `—` | `co.hinge.auth.data.AuthSettingsResponse` |
| POST | `/auth/sms` | `jtf.a` | `co.hinge.domain.models.auth.FirebaseSmsCredentials` | `co.hinge.domain.models.auth.NewAuthResponse` |
| PUT | `/auth/sms` | `jbh.k` | `co.hinge.domain.models.auth.AddFirebaseCredentials` | `kotlin.Unit` |
| POST | `/auth/sms/v2` | `z5i.a` | `co.hinge.auth.data.VerifySmsCodeRequest` | `co.hinge.domain.models.auth.NewAuthResponse` |
| PUT | `/auth/sms/v2` | `a6i.a` | `co.hinge.auth.data.VerifySmsCodeRequest` | `kotlin.Unit` |
| POST | `/auth/sms/v2/initiate` | `z5i.b` | `co.hinge.auth.data.SendSmsCodeRequest` | `kotlin.Unit` |
| GET | `/authz/permissions` | `jbh.s` | `—` | `co.hinge.domain.models.auth.AuthPermissionsResponse` |
| GET | `/boost` | `jbh.l` | `—` | `co.hinge.domain.models.boost.BoostStatusResponse` |
| GET | `/boost/bystart` | `jbh.J` | `—` | `co.hinge.domain.models.boost.PastBoostResponse` |
| DELETE | `/bpyk` | `up1.a` | `—` | `kotlin.Unit` |
| GET | `/bpyk` | `up1.d` | `—` | `co.hinge.blocklist.domain.BlockedContactsResponse` |
| POST | `/bpyk` | `up1.c` | `co.hinge.blocklist.domain.BlockContactRequest` | `co.hinge.blocklist.domain.BlockContactResponse` |
| DELETE | `/bpyk/{uuid}` | `up1.b` | `—` | `kotlin.Unit` |
| POST | `/cdn/token` | `jbh.s0` | `co.hinge.domain.models.cdn.CdnSignatureRequest` | `co.hinge.domain.models.cdn.CdnSignature` |
| POST | `/cdn/v1/token/connection-asset-url` | `jbh.z` | `co.hinge.domain.models.chat.VoiceNoteUrlRequest` | `co.hinge.domain.models.chat.VoiceNoteUrlResponse` |
| POST | `/clienttelemetryauth/token` | `nkj.a` | `—` | `co.hinge.telemetry.token.TelemetryTokenResponse` |
| POST | `/codeval/device/resend` | `oh5.a` | `co.hinge.auth_verification.data.device.api.ResendDeviceVerificationCodeRequest` | `kotlin.Unit` |
| POST | `/codeval/email/resend` | `nr6.a` | `—` | `kotlin.Unit` |
| POST | `/codeval/email/validate` | `nr6.b` | `co.hinge.auth_verification.data.email.api.ValidateEmailVerificationCodeRequest` | `kotlin.Unit` |
| GET | `/config/safetyarticles` | `jbh.j0` | `—` | `co.hinge.domain.dto.safetycenter.SafetyArticlesResponse` |
| GET | `/config/v3` | `jbh.Y` | `—` | `co.hinge.domain.models.configs.ConfigResponse` |
| GET | `/config/v3/preferences` | `jbh.x` | `—` | `co.hinge.domain.models.accounts.PreferenceConfig` |
| PUT | `/connection/hide` | `jbh.u` | `co.hinge.domain.dto.HideRequest` | `kotlin.Unit` |
| POST | `/connection/lanenudge/view` | `jbh.o0` | `co.hinge.domain.dto.RecordLaneNudgeViewedRequest` | `kotlin.Unit` |
| PATCH | `/connection/phonenumber` | `jbh.r` | `co.hinge.domain.models.subjects.NumberExchangedRequest` | `kotlin.Unit` |
| GET | `/connection/subject/{subjectId}` | `jbh.W` | `—` | `co.hinge.domain.models.subjects.Match` |
| PUT | `/connection/unhide` | `jbh.O` | `co.hinge.domain.dto.HideRequest` | `kotlin.Unit` |
| POST | `/connection/unmatchreporting/remove` | `t7e.b` | `co.hinge.unmatched_reporting.data.RemovePastMatchRequest` | `kotlin.Unit` |
| GET | `/connection/unmatchreporting/unmatches` | `t7e.a` | `—` | `co.hinge.unmatched_reporting.data.PastMatchesResponse` |
| GET | `/connection/v2` | `jbh.g0` | `—` | `co.hinge.domain.models.subjects.ConnectionsResponse` |
| GET | `/connection/v2/matchnote/{subjectId}` | `slb.b` | `—` | `co.hinge.matchnote.logic.SubjectMatchNoteResponse` |
| GET | `/consent/user/blocking` | `nx3.c` | `—` | `co.hinge.domain.models.tsp.UserBlockingConsentResponse` |
| POST | `/consent/user/blocking` | `nx3.d` | `co.hinge.domain.models.tsp.UserBlockingConsentRequest` | `kotlin.Unit` |
| POST | `/consent/user/get` | `nx3.f` | `co.hinge.domain.models.tsp.StoredCategoriesAndConsentsBody` | `co.hinge.domain.models.tsp.CategoriesAndConsentsResponse` |
| GET | `/consent/user/message` | `nx3.a` | `—` | `co.hinge.domain.models.tsp.UserConsentResponse` |
| POST | `/consent/user/message` | `nx3.e` | `co.hinge.domain.models.tsp.UserConsentRequest` | `kotlin.Unit` |
| POST | `/consent/user/update` | `nx3.b` | `co.hinge.domain.models.tsp.UpdateCategoriesAndConsentsBody` | `co.hinge.domain.models.tsp.CategoriesAndConsentsResponse` |
| DELETE | `/content/v1` | `jbh.T` | `—` | `kotlin.Unit` |
| POST | `/content/v1/answer/evaluate` | `jbh.A` | `co.hinge.domain.models.promptFeedback.PromptEvaluationRequest` | `qpg<co.hinge.domain.models.promptFeedback.PromptEvaluationResponse>` |
| PUT | `/content/v1/answers` | `hyk.b` | `java.util.List<co.hinge.domain.models.accounts.ApiContentAnswerUpdate>` | `kotlin.Unit` |
| POST | `/content/v1/date_idea` | `jbh.Z` | `co.hinge.domain.dto.DateIdeasPromptRequest` | `co.hinge.domain.dto.PostContentResponse` |
| DELETE | `/content/v1/endorsements` | `s78.b` | `—` | `kotlin.Unit` |
| PUT | `/content/v1/endorsements` | `s78.a` | `co.hinge.friends_take.data.impl.UpdateActiveEndorsementsRequest` | `kotlin.Unit` |
| POST | `/content/v1/ephemeral_answer` | `jbh.q0` | `co.hinge.domain.dto.LtpAnswerRequest` | `co.hinge.domain.dto.LtpAnswerResponse` |
| PUT | `/content/v1/photos` | `jbh.a0` | `co.hinge.domain.models.profile.media.UpdatePlayerPhotosRequest` | `kotlin.Unit` |
| POST | `/content/v1/prompt_poll` | `jbh.Q` | `co.hinge.domain.dto.PromptPollRequest` | `co.hinge.domain.dto.PostContentResponse` |
| GET | `/content/v1/settings` | `jbh.o` | `—` | `co.hinge.domain.dto.ContentSettingsResponse` |
| PATCH | `/content/v1/settings` | `jbh.S` | `co.hinge.domain.dto.ContentSettingsRequest` | `kotlin.Unit` |
| GET | `/content/v1/tips` | `zb4.a` | `—` | `co.hinge.subsystem.profile.convotips.model.FetchConversationTipsResponse` |
| POST | `/content/v1/video_prompt` | `jbh.m0` | `co.hinge.domain.dto.VideoPromptRequest` | `co.hinge.domain.dto.PostContentResponse` |
| GET | `/content/v2` | `jbh.q` | `—` | `co.hinge.domain.dto.PlayerContentResponseV2` |
| POST | `/content/v2/public` | `jbh.G` | `co.hinge.domain.models.accounts.PublicContentRequest` | `java.util.List<co.hinge.domain.dto.PublicContentResponseV2>` |
| PATCH | `/dlp/user` | `hyk.j` | `co.hinge.domain.models.accounts.PatchDlpUserRequest` | `java.lang.Object` |
| POST | `/endorsement/link` | `zsh.a` | `co.hinge.friends_take.model.EndorsementLinkRequest` | `co.hinge.friends_take.model.EndorsementLinkResponse` |
| POST | `/ephemeral_prompts` | `jbh.t0` | `—` | `co.hinge.domain.dto.LtpPromptsResponse` |
| GET | `/flag/config` | `ug0.c` | `—` | `co.hinge.domain.models.configs.FlagConfigResponse` |
| GET | `/flag/hiddenword` | `g49.b` | `—` | `co.hinge.hiddenwords.models.HiddenWordsResponse` |
| POST | `/flag/hiddenword/add` | `g49.a` | `co.hinge.hiddenwords.models.HiddenWordsRequest` | `co.hinge.hiddenwords.models.HiddenWordsResponse` |
| POST | `/flag/hiddenword/remove` | `g49.d` | `co.hinge.hiddenwords.models.HiddenWordsRequest` | `co.hinge.hiddenwords.models.HiddenWordsResponse` |
| GET | `/flag/settings` | `g49.c` | `—` | `co.hinge.hiddenwords.models.GetHarmfulCommentAutoFilterResponse` |
| PATCH | `/flag/settings` | `g49.e` | `co.hinge.hiddenwords.models.HarmfulCommentAutoFilterRequest` | `kotlin.Unit` |
| POST | `/flag/textreview` | `ug0.a` | `co.hinge.subsystem.are_you_sure.impl.data.HarmfulContentModelRequest` | `co.hinge.subsystem.are_you_sure.impl.data.HarmfulContentModelResponse` |
| POST | `/flag/textreview/endchat` | `ug0.b` | `co.hinge.subsystem.are_you_sure.impl.data.HarmfulContentModelRequest` | `co.hinge.subsystem.are_you_sure.impl.data.HarmfulContentModelResponse` |
| PATCH | `/flow` | `qt7.d` | `co.hinge.flowService.impl.data.api.models.PatchFlowRequest` | `co.hinge.flowService.impl.data.api.models.PatchFlowResponse` |
| POST | `/flow` | `qt7.b` | `co.hinge.flowService.impl.data.api.models.GetFlowsRequest` | `co.hinge.flowService.impl.data.api.models.GetFlowsResponse` |
| PATCH | `/flow/position` | `qt7.a` | `co.hinge.flowService.impl.data.api.models.PatchFlowPositionRequest` | `kotlin.Unit` |
| POST | `/flow/{flowName}` | `qt7.c` | `co.hinge.flowService.impl.data.api.models.GetFlowRequest` | `co.hinge.flowService.impl.data.api.models.GetFlowResponse` |
| POST | `/freshstart` | `jbh.M` | `—` | `kotlin.Unit` |
| GET | `/freshstart/eligible` | `jbh.K` | `—` | `co.hinge.domain.models.freshStart.FreshStartEligibilityResponse` |
| GET | `/geocode/json` | `yh8.a` | `—` | `co.hinge.geocoding.models.GeocodeResponse` |
| GET | `/geocode/json` | `yh8.b` | `—` | `co.hinge.geocoding.models.GeocodeResponse` |
| DELETE | `/identity` | `jbh.m` | `—` | `kotlin.Unit` |
| POST | `/identity/install` | `jtf.d` | `co.hinge.domain.models.auth.Install` | `kotlin.Unit` |
| GET | `/idverification/link` | `af9.b` | `—` | `co.hinge.subsystem.idverification.data.model.IdVerificationLinkResponse` |
| POST | `/idverification/link` | `af9.c` | `co.hinge.subsystem.idverification.data.model.IdVerificationLinkRequest` | `co.hinge.subsystem.idverification.data.model.IdVerificationLinkResponse` |
| GET | `/idverification/status` | `af9.a` | `—` | `co.hinge.subsystem.idverification.data.model.IdVerificationStatusResponse` |
| POST | `/idverification/v2` | `ec7.a` | `co.hinge.subsystem.idverification.impl.data.IdvSessionRequestBody` | `co.hinge.subsystem.idverification.impl.data.IdvSessionRequestResponse` |
| POST | `/image/upload` | `eo2.d` | `multipart parameters` | `co.hinge.cdn.models.UploadResponse` |
| POST | `/inappnotifications/v1/view` | `sl9.b` | `co.hinge.inappnotifications.models.TemplatedNotificationViewedRequest` | `kotlin.Unit` |
| POST | `/inappnotifications/v1/view` | `sl9.d` | `co.hinge.inappnotifications.models.InAppNotificationsRequest` | `kotlin.Unit` |
| GET | `/inappnotifications/v1/views` | `sl9.c` | `—` | `co.hinge.inappnotifications.models.InAppNotificationsResponse` |
| GET | `/like/v2` | `jbh.t` | `—` | `co.hinge.domain.models.likesyou.LikesResponse` |
| POST | `/like/v2/hidden/feedback` | `jbh.u0` | `co.hinge.domain.models.likesyou.HarmfulCommentFeedbackRequest` | `kotlin.Unit` |
| GET | `/like/v2/matchnote/{subjectId}` | `slb.a` | `—` | `co.hinge.matchnote.logic.SubjectMatchNoteResponse` |
| GET | `/likelimit` | `jbh.k0` | `—` | `co.hinge.domain.models.subjects.LikeLimitResponse` |
| POST | `/likelimit/consume` | `jbh.g` | `co.hinge.domain.ConsumeLikeLimitRequest` | `co.hinge.domain.models.subjects.LikeLimitResponse` |
| GET | `/login/config` | `jtf.c` | `—` | `co.hinge.domain.models.configs.LoginConfigResponse` |
| POST | `/lsp/feedback` | `jbh.d0` | `co.hinge.domain.models.promptFeedback.PromptEvaluationFeedbackRequest` | `kotlin.Unit` |
| POST | `/message/v2/harmfulreview` | `jbh.h` | `co.hinge.domain.models.chat.PotentiallyHarmfulMessageReviewRequest` | `co.hinge.domain.models.chat.PotentiallyHarmfulMessageReviewResponse` |
| POST | `/message/v2/harmfulreview/unmute` | `jbh.V` | `—` | `kotlin.Unit` |
| POST | `/message/voicenote/transcription` | `jbh.i` | `co.hinge.domain.models.chat.RequestAudioTranscripts` | `co.hinge.domain.models.chat.VoiceNotesAudioTranscriptsResponse` |
| POST | `/metric/analytics/v1` | `fqk.a` | `co.hinge.foundation.ube.domain.network.UbeEventRequest` | `kotlin.Unit` |
| POST | `/metric/v2` | `jbh.n0` | `java.util.List<co.hinge.domain.Metric>` | `kotlin.Unit` |
| POST | `/metric/v3/noauth` | `frk.a` | `java.util.List<co.hinge.domain.Metric>` | `kotlin.Unit` |
| GET | `/notification/v1/inbox` | `sl9.a` | `—` | `okhttp3.ResponseBody` |
| GET | `/notification/v1/inbox` | `sl9.f` | `—` | `okhttp3.ResponseBody` |
| GET | `/notification/v1/settings` | `jbh.P` | `—` | `co.hinge.domain.models.notifications.NotificationSettingsPayload` |
| POST | `/notification/v1/settings` | `hyk.a` | `co.hinge.domain.models.notifications.NotificationSettingsPayload` | `kotlin.Unit` |
| POST | `/notification/v1/settings` | `jbh.a` | `co.hinge.domain.models.notifications.NotificationSettingsPayload` | `kotlin.Unit` |
| POST | `/notification/v1/settings/chat` | `jbh.f` | `co.hinge.domain.models.chat.ChatSpecificNotificationForSubject` | `kotlin.Unit` |
| GET | `/notification/v1/settings/chats` | `jbh.d` | `—` | `co.hinge.domain.models.chat.ChatSpecificNotificationsResponse` |
| POST | `/notifications/v1/interaction` | `sl9.e` | `co.hinge.inappnotifications.models.TemplatedNotificationInteractionRequest` | `kotlin.Unit` |
| PUT | `/offers/activate` | `hdd.b` | `co.hinge.offers.models.network.ActivateOfferRequest` | `co.hinge.offers.models.network.OfferResponse` |
| GET | `/offers/eligible` | `hdd.c` | `—` | `co.hinge.offers.models.network.OfferEligibilityResponse` |
| POST | `/offers/v2/eligible` | `hdd.a` | `co.hinge.offers.models.network.OfferEligibilityV2Request` | `java.util.List<co.hinge.offers.models.network.OfferEligibilityV2Response>` |
| POST | `/preference/v2/pool-health` | `jbh.v` | `—` | `co.hinge.domain.models.poolhealth.PoolHealthResponse` |
| GET | `/preference/v2/selected` | `jbh.w` | `—` | `co.hinge.domain.models.accounts.SelectedPreferences` |
| PATCH | `/preference/v2/selected` | `jbh.r0` | `java.util.List<co.hinge.domain.models.accounts.PreferencesRequest>` | `co.hinge.domain.models.accounts.PatchPreferencesResponse` |
| GET | `/profilestate/basics/missing` | `hyk.c` | `—` | `co.hinge.domain.models.profile.MissingProfileStateBasicsResponse` |
| GET | `/profilestate/profile` | `hyk.o` | `—` | `co.hinge.domain.models.profile.ProfileStatusResponse` |
| POST | `/prompts` | `hyk.e` | `co.hinge.domain.models.configs.prompts.ApiPromptsRequestBody` | `co.hinge.domain.models.configs.prompts.ApiPromptsResponse` |
| POST | `/rate/v1/match` | `jbh.D` | `co.hinge.domain.MatchRatingRequest` | `co.hinge.domain.models.subjects.RatingResponse` |
| POST | `/rate/v2/initiate` | `jbh.C` | `co.hinge.domain.InitiateRatingRequest` | `co.hinge.domain.models.subjects.RatingResponse` |
| POST | `/rate/v2/respond` | `jbh.U` | `co.hinge.domain.RespondRatingRequest` | `co.hinge.domain.models.subjects.RatingResponse` |
| POST | `/rec/v2` | `jbh.B` | `co.hinge.domain.models.subjects.RecommendationRequest` | `qpg<co.hinge.domain.models.subjects.RecommendationResponse>` |
| POST | `/report/` | `jbh.E` | `java.util.List<co.hinge.domain.Report>` | `kotlin.Unit` |
| GET | `/report/config` | `jbh.e` | `—` | `qpg<co.hinge.domain.models.configs.ApiReportConfigResponse>` |
| GET | `/review/request` | `qc0.a` | `—` | `co.hinge.domain.models.configs.RateTheAppResponse` |
| POST | `/review/request` | `qc0.b` | `—` | `kotlin.Unit` |
| GET | `/selfieverification` | `geh.a` | `—` | `co.hinge.subsystem.selfie_verification.impl.data.SelfieStatusResponse` |
| POST | `/selfieverification/consent` | `geh.b` | `co.hinge.subsystem.selfie_verification.impl.data.SelfieConsentRequest` | `co.hinge.subsystem.selfie_verification.data.SelfieConsentResponse` |
| GET | `/selfieverification/consent/disclaimer` | `geh.f` | `—` | `co.hinge.subsystem.selfie_verification.impl.data.LivenessEduContentResponse` |
| GET | `/selfieverification/eligibility` | `geh.d` | `—` | `co.hinge.subsystem.selfie_verification.data.SelfieEligibilityResponse` |
| GET | `/selfieverification/facetec/devicekey` | `cc7.a` | `—` | `co.hinge.facetec.impl.DeviceKeyResponse` |
| POST | `/selfieverification/v2/liveness-check` | `geh.c` | `co.hinge.subsystem.selfie_verification.impl.data.FaceScanSessionRequestBody` | `co.hinge.subsystem.selfie_verification.impl.data.FaceScanSessionRequestResponse` |
| POST | `/selfieverification/v2/submit` | `geh.e` | `co.hinge.subsystem.selfie_verification.impl.data.FaceScanSessionRequestBody` | `co.hinge.subsystem.selfie_verification.impl.data.FaceScanSessionRequestResponse` |
| POST | `/signal/v1` | `jbh.l0` | `—` | `co.hinge.domain.models.signal.SignalResponse` |
| GET | `/standouts/curateddiscover` | `jbh.I` | `—` | `qpg<co.hinge.domain.models.subjects.CuratedDiscoverResponse>` |
| GET | `/standouts/v3` | `jbh.L` | `—` | `qpg<co.hinge.domain.models.subjects.StandoutsResponse>` |
| GET | `/statement/copy` | `te0.a` | `—` | `co.hinge.subsystem.login.banned.data.GetAppealNoticeCopy` |
| GET | `/statement/removedcontent` | `u44.b` | `—` | `co.hinge.content_takedown.models.RemovedContentResponse` |
| POST | `/statement/removedcontent/acknowledge` | `u44.d` | `—` | `kotlin.Unit` |
| POST | `/statement/removedcontent/acknowledge/batch` | `u44.c` | `co.hinge.content_takedown.models.AcknowledgeRemovedContentRequest` | `kotlin.Unit` |
| GET | `/statement/warning` | `dy6.a` | `—` | `co.hinge.enforcement_fairness.data.dto.EnforcementWarningResponse` |
| POST | `/statement/warning/acknowledge` | `dy6.b` | `co.hinge.enforcement_fairness.data.dto.AcknowledgeWarningRequest` | `kotlin.Unit` |
| POST | `/statement/warning/appeal` | `dy6.c` | `co.hinge.enforcement_fairness.data.dto.SubmitAppealRequest` | `kotlin.Unit` |
| GET | `/store/boost` | `jbh.c` | `—` | `co.hinge.domain.models.boost.BoostCountResponse` |
| POST | `/store/boost/activate` | `jbh.c0` | `—` | `co.hinge.domain.models.boost.BoostActivateResponse` |
| POST | `/store/receipt-consumable` | `am1.a` | `co.hinge.billing.models.network.Receipt` | `kotlin.Unit` |
| POST | `/store/v1/checkout` | `am1.c` | `co.hinge.billing.models.network.CheckoutRequestV1` | `co.hinge.billing.models.network.CheckoutResponseV1` |
| POST | `/store/v1/customer/portal` | `am1.e` | `co.hinge.billing.models.network.CustomerPortalRequestV1` | `co.hinge.billing.models.network.CustomerPortalResponseV1` |
| POST | `/store/v1/customer/portal` | `jbh.R` | `co.hinge.domain.models.store.CustomerPortalRequest` | `co.hinge.domain.models.store.CustomerPortalResponse` |
| POST | `/store/v1/transaction/status` | `am1.d` | `co.hinge.billing.models.network.TransactionStatusRequestV1` | `co.hinge.billing.models.network.TransactionStatusResponseV1` |
| GET | `/store/v2/account` | `jbh.p` | `—` | `co.hinge.domain.models.store.StoreAccountResponse` |
| POST | `/store/v2/subscription/android` | `am1.b` | `co.hinge.billing.models.network.ReceiptV2` | `kotlin.Unit` |
| POST | `/store/v6/product` | `am1.f` | `co.hinge.billing.models.network.ProductsV6Request` | `co.hinge.billing.models.network.ProductsV6Response` |
| GET | `/user/circle/progress` | `q73.a` | `—` | `co.hinge.circle.impl.data.CircleProgressResponse` |
| GET | `/user/config` | `jbh.F` | `—` | `co.hinge.domain.models.configs.UserConfigResponse` |
| GET | `/user/export` | `jbh.N` | `—` | `okhttp3.ResponseBody` |
| POST | `/user/export` | `jbh.H` | `co.hinge.domain.models.accounts.dataexport.DataExportRequest` | `co.hinge.domain.models.accounts.dataexport.DataExportStatusResponse` |
| GET | `/user/export/status` | `jbh.h0` | `—` | `co.hinge.domain.models.accounts.dataexport.DataExportStatusResponse` |
| POST | `/user/pause` | `u9e.a` | `co.hinge.pause.data.UpdateAccountPauseStateRequest` | `kotlin.Unit` |
| GET | `/user/repeat` | `jbh.j` | `—` | `kotlin.Unit` |
| POST | `/user/v2/curateddiscover/feedback` | `hyk.r` | `co.hinge.domain.models.curateddiscover.ProfileCuratedDiscoverFeedbackRequest` | `kotlin.Unit` |
| POST | `/user/v2/curateddiscover/feedback/batch` | `hyk.k` | `co.hinge.domain.models.curateddiscover.BatchCuratedDiscoverFeedbackRequest` | `kotlin.Unit` |
| PUT | `/user/v2/profile/email` | `hyk.f` | `co.hinge.domain.models.accounts.PutUserProfileEmailRequest` | `co.hinge.domain.models.accounts.PutUserProfileEmailResponse` |
| GET | `/user/v2/usertraits` | `hyk.m` | `—` | `co.hinge.user.api.models.UserTraitsResponse` |
| PUT | `/user/v2/usertraits/identity` | `hyk.n` | `co.hinge.user.api.models.PutTraitPreferencesRequest` | `kotlin.Unit` |
| GET | `/user/v2/usertraits/identity_preference_opt_out` | `hyk.l` | `—` | `co.hinge.user.api.models.IdentityPreferenceOptOutResponse` |
| POST | `/user/v2/usertraits/identity_preference_opt_out` | `hyk.d` | `co.hinge.user.api.models.IdentityPreferenceOptOutRequest` | `kotlin.Unit` |
| PUT | `/user/v2/usertraits/preference` | `hyk.p` | `co.hinge.user.api.models.PutTraitPreferencesRequest` | `kotlin.Unit` |
| GET | `/user/v3` | `hyk.g` | `—` | `co.hinge.domain.models.accounts.UserResponseV3` |
| PATCH | `/user/v3` | `hyk.i` | `co.hinge.domain.models.accounts.UserRequestV3` | `co.hinge.domain.models.accounts.PatchUserResponse` |
| GET | `/user/v3/chat_insights_opt_out` | `hyk.h` | `—` | `co.hinge.user.api.models.ChatInsightsOptOutResponse` |
| POST | `/user/v3/chat_insights_opt_out` | `hyk.q` | `co.hinge.user.api.models.ChatInsightsOptOutRequest` | `kotlin.Unit` |
| POST | `/user/v3/public` | `jbh.v0` | `co.hinge.domain.models.accounts.PublicProfilesRequest` | `java.util.List<co.hinge.domain.models.accounts.SubjectUserResponse>` |
| GET | `/user/v3/relocationlimit` | `rgg.a` | `—` | `co.hinge.relocation.data.models.RelocationLimitResponse` |
| POST | `/v1/personalized` | `mbe.b` | `co.hinge.paywallgateway.models.V1PersonalizedRequest` | `co.hinge.paywallgateway.models.V1PersonalizedResponse` |
| POST | `/v1/personalized/viewed` | `mbe.a` | `co.hinge.paywallgateway.models.V1PersonalizedViewedRequest` | `kotlin.Unit` |
| POST | `/verificationstate/consent` | `v4l.a` | `co.hinge.subsystem.verification_state.impl.data.VerificationConsentRequest` | `co.hinge.subsystem.verification_state.impl.data.VerificationConsentResponse` |
| GET | `/verificationstate/pending` | `v4l.b` | `—` | `co.hinge.subsystem.verification_state.impl.data.PendingVerificationsResponse` |
| POST | `/video/upload` | `eo2.a` | `multipart parameters` | `co.hinge.cdn.models.UploadResponse` |
| POST | `/video/upload` | `eo2.b` | `multipart parameters` | `co.hinge.cdn.models.UploadResponse` |
| POST | `/video/upload` | `eo2.c` | `multipart parameters` | `co.hinge.cdn.models.UploadResponse` |
| GET | `/wemet/config` | `jbh.i0` | `—` | `co.hinge.domain.models.configs.WeMetConfigResponse` |
| POST | `/wemet/survey` | `jbh.X` | `co.hinge.domain.models.we_met.WeMetSurveyStateRequest` | `kotlin.Unit` |
| GET | `/wemet/surveystatus` | `jbh.b0` | `—` | `co.hinge.domain.models.we_met.WeMetSurveyStateResponse` |
| GET | `/whatworks/v1/guides` | `jbh.y` | `—` | `java.util.List<co.hinge.domain.models.whatworks.WhatWorksGuideResponse>` |

## Native libraries and resources

The full bundle scan inspected **11 native libraries** and **186 resource/asset entries**, producing **121 distinct URL-string candidates**. Entries and candidates retain archive member names, SHA-256 hashes, and byte offsets. Query values are excluded and token-like path segments are redacted.

These are string-only observations. License/documentation URLs, XML schema namespaces, SDK service prefixes, and UI links are not promoted to API operations. This does not execute native code or establish behavior for encrypted, encoded, concatenated, remotely configured, or runtime-generated URLs.

## Evidence and reproduction

Annotation meanings are established by the compiled Retrofit request factory `defpackage/dlh.java`. The extractor reads annotation directories, parameter annotation sets, and generic method signatures from every DEX inside the supplied APK/APKM. The original DEX method index is retained in each row.

Run `python3 research/hinge/tools/extract_android_http.py --self-test` for parser self-checks. To regenerate, provide `--apk /absolute/path/to/bundle.apkm --sources /absolute/path/to/jadx-simple/sources`. The script makes no network calls and uses only the Python standard library.

## Limits

- Service base URLs must be linked through DI/client construction or captured traffic. Leading-slash normalization is for comparison only: raw relative versus absolute Retrofit paths are retained because base paths can change resolution.
- Parameter bindings include Path, Query/QueryMap, Header/HeaderMap, Body, and multipart data. A body typed Map/Any/opaque response does not establish all allowed fields.
- JSON adapter key lists establish recognized top-level properties. Missing a null-rejection helper is not evidence a field is nullable; default constructors and custom adapters can alter behavior. Sealed adapters record discriminator labels and subtype registrations. Enum records distinguish explicit Moshi JSON annotations, runtime name literals, and obfuscated field names; none alone proves a custom adapter's wire encoding.
- Direct builder sites can belong to interceptors/SDK internals and may not issue an independent operation. URL literals include documentation, web links, and disabled/test code; they are not counted as calls.
- The whole-app Java decompiler reported errors. The declaration inventory is DEX-based; field/serializer evidence whose Java source failed is labelled rather than guessed.
