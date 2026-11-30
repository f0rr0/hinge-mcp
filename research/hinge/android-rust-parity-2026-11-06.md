# Rust versus Android API evidence — 6 November 2026

This table audits every current OpenAPI operation. A matching route corroborates
the contract family; it does not establish full headers, serializer, native-token,
or nested-response parity. Typed helpers can deliberately expose a subset.
HTTP recorded-call counts refer to the original 04:14:14 HAR; the later
[reinstall](ios-reinstall-capture-2026-11-06.md) and [restart](ios-restart-capture-2026-11-06.md) reports add further observations.
The machine-readable audit records request/response key differences and source hashes.

[Detailed parity data](captures/android-2026-11-06.rust-parity.json) · [HTTP inventory](android-http-api-2026-11-06.md)

| Method / path | Android evidence | iOS recorded calls | Rust surface | Notes |
| --- | --- | ---: | --- | --- |
| POST /auth/device/validate | Retained HTTP declaration | 0 | typed | Android confirms code/caseId/deviceId/installId, matching the current body; challenge selection remains platform/config dependent. |
| GET /auth/settings | Retained HTTP declaration | 1 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| POST /auth/sms/v2 | Retained HTTP declaration | 1 | typed | VerifySmsCodeRequest confirms deviceId/installId/phoneNumber/otp. Matching this body does not establish all auth/challenge behavior. |
| POST /auth/sms/v2/initiate | Retained HTTP declaration | 1 | typed | SendSmsCodeRequest confirms deviceId/phoneNumber, matching the iOS body. Platform auth selection and token/header behavior still differ. |
| GET /authz/permissions | Retained HTTP declaration | 1 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| POST /chat.v1.ChatService/CreateConversation | Wire adapter + recorded RPC | 1 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| POST /chat.v1.ChatService/ListConversations | Wire adapter + recorded RPC | 1 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| POST /chat.v1.ChatService/ListMessages | Wire adapter + recorded RPC | 8 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| POST /chat.v1.ChatService/SendMessage | Wire adapter + recorded RPC | 13 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| GET /connection/subject/{subjectId} | Retained HTTP declaration | 0 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| GET /connection/v2 | Retained HTTP declaration | 1 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| GET /connection/v2/matchnote/{subjectId} | Retained HTTP declaration | 0 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| DELETE /content/v1 | Retained HTTP declaration | 0 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| POST /content/v1/answer/evaluate | Retained HTTP declaration | 0 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| PUT /content/v1/answers | Retained HTTP declaration | 0 | typed | Array-of-answer-update contract corroborated; no claim of full nested media-workflow parity. |
| POST /content/v1/prompt_poll | Retained HTTP declaration | 0 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| GET /content/v1/settings | Retained HTTP declaration | 1 | typed | All three settings are nullable in Android; Rust now preserves absent/null smart-photo opt-in. |
| PATCH /content/v1/settings | Retained HTTP declaration | 0 | typed | All three settings are nullable in Android; Rust now preserves absent/null smart-photo opt-in. |
| POST /content/v1/video_prompt | Retained HTTP declaration | 0 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| GET /content/v2 | Retained HTTP declaration | 2 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| POST /content/v2/public | Retained HTTP declaration | 4 | typed | Rust now retains the Android predictionId field. |
| POST /flag/textreview | Retained HTTP declaration | 0 | internal_and_raw | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| POST /identity/install | Retained HTTP declaration | 0 | typed | Typed conditional install registration, observed in the later reinstall capture. Fresh clients register immediately before OTP; known installations skip the request. |
| GET /like/subject/{subjectId} | Not found | 0 | typed | No matching retained Android declaration. Absence does not prove removal or iOS unavailability. |
| GET /like/v2 | Retained HTTP declaration | 1 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| GET /likelimit | Retained HTTP declaration | 1 | typed | Rust normalizes likesLeft-style counters and now retains alcPriorityLikesLeft. |
| GET /login/config | Retained HTTP declaration | 1 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| GET /notification/v1/settings | Retained HTTP declaration | 1 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| GET /preference/v2/selected | Retained HTTP declaration | 1 | typed | PATCH wraps one Preferences object in an array, corroborating Android List<PreferencesRequest>. Exposed preference fields remain a subset. |
| PATCH /preference/v2/selected | Retained HTTP declaration | 0 | typed | PATCH wraps one Preferences object in an array, corroborating Android List<PreferencesRequest>. Exposed preference fields remain a subset. |
| POST /prompts | Retained HTTP declaration | 2 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| POST /rate/v2/initiate | Retained HTTP declaration | 1 | typed | Rust now exposes topPhotoContentId and string-map data; no values are invented by default. |
| POST /rate/v2/respond | Retained HTTP declaration | 0 | typed | Rust now exposes optional hasPairing/content/data and nullable sortType; iOS defaults remain omitted. |
| POST /rec/v2 | Retained HTTP declaration | 2 | typed | Rust now exposes optional integer genderPrefId; None leaves iOS request bytes unchanged. |
| GET /standouts/v3 | Retained HTTP declaration | 1 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| GET /store/v2/account | Retained HTTP declaration | 2 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| GET /user/export/status | Retained HTTP declaration | 1 | typed | Rust now retains deliverySignedUrl separately from the previously exposed url field. |
| GET /user/repeat | Retained HTTP declaration | 0 | typed | See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity. |
| GET /user/v2/traits | Not found | 0 | typed | No matching declaration. Android instead declares GET /user/v2/usertraits with UserTraitsResponse; no global route substitution is made without validating its contract. |
| GET /user/v3 | Retained HTTP declaration | 2 | typed | PATCH deliberately updates profile only; Android also supports paused/lastActiveOptIn/circleOptIn. These extra controls are not implemented. |
| PATCH /user/v3 | Retained HTTP declaration | 0 | typed | PATCH deliberately updates profile only; Android also supports paused/lastActiveOptIn/circleOptIn. These extra controls are not implemented. |
| POST /user/v3/public | Retained HTTP declaration | 4 | typed | Android supports optional location query; current helper sends ids/viewToken without it. |

## Interpretation and limits

- All Android operations without a documented Rust operation remain in the JSON audit, with declaration IDs and DTO links. Raw arbitrary-path access does not mark them implemented.
- Auth and transport differences are detailed in [Android transport/security](android-transport-security-2026-11-06.md). The Rust defaults remain iOS. No cosmetic Android mode is advertised.
- Chat paths, payloads, errors and scheduling are detailed in [Android chat contracts](android-chat-contracts-2026-11-06.md). Static gzip/deadline behavior must not overwrite the captured iOS transport.
- New optional request fields are caller-controlled. None leaves the recorded iOS bodies unchanged; additional response fields are retained without new network calls.
- Nested DTOs, null/default handling, enums, ordering and app/device proofs require the linked evidence and native traffic; a top-level key comparison alone cannot prove parity.
- Calls not present in this Android release can still be valid iOS or older APIs. The audit does not infer removal, account eligibility, or server acceptance from absence.
