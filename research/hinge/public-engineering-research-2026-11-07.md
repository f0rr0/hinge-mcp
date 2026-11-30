# Public Hinge engineering and safety research

Checked **7 November 2026** for the dating app, alongside inspected iOS
**10.11.0 / 11694** and Android **10.12.0 / 168201331**. This supplement adds
public engineering evidence to the [native reconciliation](native-client-reconciliation-2026-11-07.md)
and [upstream mechanism research](native-architecture-research-2026-11-07.md).
The [source and claim ledger](captures/public-2026-11-07.engineering-research.json)
records dates, attribution, immutable source pins, native matches and limits.

Research followed company disclosures into named engineers' work, their linked
repositories, upstream contributions and vendor documentation. Inclusion requires
a useful connection to an inspected component, a remaining workflow or an
architecture/enforcement uncertainty. Employment claims are attributed to their
authors and dated documents. Personal projects, generic vendor capabilities and
organization forks cannot establish deployed Hinge behavior. Captured and compiled
client contracts remain the authority for request construction. No Hinge API
requests or app execution were used for this research.

## Backend: reported service boundaries, with distinct evidence scopes

Jake Voytko's **23 October 2026** first-person engineering account describes
creating backend gRPC services that call existing gRPC servers, with Terraform
configuration and separate development/production environments. He also describes
mobile build tooling and internal development authentication. These support
service and environment boundaries; internal development credentials do not
describe production login. His detailed autoscaling/CPU incident is explicitly
hypothetical. [Engineer account](https://www.bitlog.com/2026/10/23/how-software-engineering-at-hinge-has-changed/).

The CNCF programme for Stephanie Pavlick's **12 November 2025** Hinge talk is
more specific about **AI Platform Core**: self-service online model deployment
using Ray Serve, MLflow and Grafana, interfaces following internal gRPC and
OpenTelemetry conventions, and standardized SLIs. Model engineers use that
platform without directly managing Kubernetes/Helm. This is a published talk
abstract, not a recovered implementation or transcript. It scopes an ML-serving
platform, rather than every REST or chat service. [CNCF programme](https://endusers.cncf.io/events/2025/kubecon-na/).

The useful second-degree backend chain is **Hinge attribution → contributor →
merged implementation**. Anyscale's **1 October 2024** Ray Data announcement
credits Hinge and `dev-goyal` for its Iceberg connector. The linked Ray
**PR #46889**, merged **15 August 2024**, implements distributed ingestion into
Ray Dataset instead of first materializing the whole table in one PyArrow table.
This establishes an attributed contribution and its design purpose, without
identifying Hinge's current installed version or commercial hosting provider.
[Vendor attribution](https://www.anyscale.com/blog/ray-data-ga),
[merged contribution](https://github.com/ray-project/ray/pull/46889).

Additional professional disclosures help distinguish subsystems. They are
role-scoped self-reports, with no claim that every named technology serves the
mobile API:

| Author and document date | Hinge-specific work reported | Boundary for this project |
| --- | --- | --- |
| Jonathan Jin, resume updated 14 December 2025 | HAI Serve with KubeRay/MLflow/Spark; internal User Traits with TensorZero/OTel/Spark/Unity Catalog; agentic observability with OpenInference/Phoenix | Internal User Traits is not bound to `/user/v2/usertraits` by this source. [Resume](https://jonathanj.in/resume.pdf) |
| Lauren Zhang, 2025 resume, exact update date unspecified | Monetization/Trust & Safety using Go, gRPC, Kafka, PostgreSQL and Split; catalog validation and pricing experiments | Supports those teams' reported stack, not endpoint-to-database mapping or risk thresholds. [Resume](https://laurenzhang.github.io/assets/lauren_zhang_resume.pdf) |
| Richie Mendelsohn, February 2026 resume describing Hinge work in 2024–2025 | Two-tower matching, offline/online evaluation and tiered LLM safety; PyTorch, Databricks, Ray, Kubernetes and Arize | Former-employee report; no proof one model powers every feed or remains unchanged. [Resume](https://richiem.github.io/resume.pdf) |

Historically, Ben Celebicic's **June 2019** CTO interview described moving a Python
monolith to Go microservices in preceding years. A newly crawled page repeating
that account does not date the migration to 2026. Adjacent companies' GraphQL,
biometrics or deployment examples are outside the Hinge account.
[Original interview](https://www.builtinnyc.com/articles/nyc-tech-trends-2019-06-13).

Hinge's current product explanation says it introduced deep-learning
recommendations in **2025**, combining preferences and activity to estimate mutual
interest. This makes older descriptions of a single matching algorithm incomplete.
It supplies neither current model weights nor a mapping from feed endpoints to
the reported serving platform. Low match volume alone therefore cannot identify
an enforcement decision. [Hinge explanation](https://hinge.co/how-we-connect-daters).

## Mobile engineering: public contributions connected to native evidence

### Swift telemetry: a specific fork branch matches a retained type

GitHub verifies [Hinge's organization](https://github.com/Hinge) against `hinge.co`.
Following its OpenTelemetry Swift fork into Niranjan Ravichandran's public
`n-ravichandran` contribution reveals two **23 October 2024** commits on
`simple-log-exporter`. The pinned source adds `SimpleHttpLogExporter` and exposes
a public persistence-preset initializer. The exporter builds an OTLP log request,
applies headers/timeouts and waits for HTTP completion using a semaphore.
[Pinned exporter](https://github.com/Hinge/opentelemetry-swift/blob/a57835d47d587f3dc1a75b751c1b60e1c8e8bd1e/Sources/Exporters/OpenTelemetryProtocolHttp/logs/SimpleHttpLogExporter.swift),
[persistence change](https://github.com/Hinge/opentelemetry-swift/blob/a57835d47d587f3dc1a75b751c1b60e1c8e8bd1e/Sources/Exporters/Persistence/PersistencePerformancePreset.swift).

The current IPA retains the exact qualified exporter type at field-descriptor
offset `0x28607b8`, the persistence preset at `0x28691dc`, and
`Telemetry.RemoteLogger` with a `LogRecordExporter` and separate `logQueue`.
The ledger records rechecked byte ranges and executable identity. This is a
specific source-family match, stronger than fork ownership. It establishes
neither compiled function equivalence nor active configuration. A synchronous
exporter also does not imply execution on the app's main thread. The file is
absent at the selected fork-main commit; checking only `main` would miss this lead.
[Pinned branch comparison](https://github.com/Hinge/opentelemetry-swift/compare/5bd5f04bc5c0ff7c3f58d3e3c2f6430f0829a05f...a57835d47d587f3dc1a75b751c1b60e1c8e8bd1e).

### Android telemetry: preserve the actual contribution history

Elijah Dangerfield's [Hinge fork PR #1](https://github.com/Hinge/opentelemetry-android/pull/1)
merged **12 November 2024**, addressing synchronous SDK initialization with
buffered exporters. The initial [upstream PR #679](https://github.com/open-telemetry/opentelemetry-android/pull/679)
closed **unmerged**. Nicklas Ansman's later
[upstream PR #709](https://github.com/open-telemetry/opentelemetry-android/pull/709)
merged **17 December 2024**: disk-space checks could block initialization, so
exporter setup moved to a background executor while signals were buffered.

This supplies a concrete explanation for asynchronous telemetry setup and delayed
export. It does not prove that the current obfuscated APK contains that exact
revision. Signal timestamps, export timestamps and user-request dependencies must
remain distinct. No source establishes synthetic telemetry as an API prerequisite.

### Build and initialization tooling: verify library presence independently

[Hinge/project-accessors](https://github.com/Hinge/project-accessors) is an original
Gradle plugin for type-safe project references across included builds. Its merged
[PR #8](https://github.com/Hinge/project-accessors/pull/8) and
[PR #32](https://github.com/Hinge/project-accessors/pull/32) lead to Ansman's
public libraries. Those links alone do not establish installed dependencies.

An independent current-APK check does retain
`se.ansman.dagger.auto.android.AutoDaggerStartupInitializer` and the priority helper
`AutoDaggerInitializerKt`. [AutoDagger's source documentation](https://github.com/ansman/auto-dagger)
explains generated Hilt bindings and AndroidX Startup initialization. The recovered
initializer calls through the Hilt entry point, and the helper orders initialization
by priority. Source-file hashes and line ranges are in the ledger. The exact
AutoDagger version is unresolved. Initialization priority does not impose one
mandatory ordering on every later HTTP request. Other linked libraries, including
Kotshi, were not promoted to installed dependencies without artifact evidence.

### Engineer accounts explain module boundaries, without supplying contracts

Jared Moskowitz's current professional page reports asynchronous iOS module
initialization and Firebase-to-Twilio SMS migration. Elijah Dangerfield's reports
Android domain-model separation, Compose features and OpenTelemetry work. These
corroborate useful questions about concurrency and wire/domain separation; neither
page dates a precise client release. An iOS portfolio claim cannot remove the
Firebase Auth implementation retained in Android.
[iOS account](https://www.jaredmoskowitz.com/),
[Android account](https://elijahdangerfield.com/experience).

Jason Pearson's **24 June 2019** Hinge AMA explicitly linked Andrew Copp's VIPER
presentation, which separates networking/persistence from interactor orchestration.
Pearson's **12 June 2025** CI post dates his initial configuration-cache work to
Hinge in 2023 and follows the technique into later public tooling. These establish
historical design/build context. They do not establish current textbook VIPER,
React Native/KMP adoption, or a serial startup request checklist.
[First-person AMA](https://www.reddit.com/r/androiddev/comments/c4pv9q/),
[linked presentation](https://github.com/andrewcopp/Lessons-from-VIPER-Presentation/blob/f0ba0121a3bfe078d8a83a2c2c76ad95d3a870f8/LessonsFromVIPER.md),
[dated CI post](https://www.jasonpearson.dev/gradle-config-cache-reuse-on-ci/).

## Security, bot detection and enforcement: separate the stages

In a **16 September 2026** interview, Hinge CPTO Ben Celebicic describes
longstanding traditional machine learning for identifying fake users and bad
actors. This confirms an organizational capability, without identifying models,
features, decision thresholds or the cause of a particular restriction.
[First-person transcript, 13:51](https://theproductpodcast.buzzsprout.com/90361/episodes/19810142-hinge-cpto-on-building-an-app-designed-to-be-deleted-merging-the-cpo-and-cto-roles-chasing-1b-in-revenue-without-chasing-engagement-ben-celebicic-e312?t=831).

Hinge's **2025 DSA workbook**, published **28 February 2026**, describes automated
spam/content detection, behavioral heuristics, warnings, selected automatic
enforcement and routing to humans. Appeals go to a separate human review team.
Its measurement caveats are substantial: automated-action counts reflect the
system enacting the action because detection provenance could not be extracted;
accuracy/recall are unavailable; its named precision measure uses accepted appeals
over all remediations, unlike conventional classifier precision. Relevant original
cells are `8_automated_means!H2:H6` and `11_qualitative!E3:E7`; the ledger retains
the workbook hash. [Official workbook](https://cdn.prod.website-files.com/67c577f5d5cf176437c09b66/69a37af179915c697e86499c_tr_hinge_20250101_20251231.xlsx).

The **2026 Australia Safe Dating Report**, covering **1 July 2025–30 June 2026**,
reports **153,356** accounts banned in its Hinge table, **96.9%** detected
proactively (page 17). Its Hinge footnote describes automated flags leading to
suspension pending human review (page 20). These self-reported figures do not
establish unique people, fully automated final decisions, or error rates. The
account-table geographic population is not explicitly resolved: the report's
Australian context does not justify relabelling the table as Australian users or
global users. Group-wide appeal statistics are not Hinge-only measurements.
[Original report, pages 4, 15, 17 and 20](https://www.australianonlinedatingcode.com.au/wp-content/uploads/2026/09/2026-Australia-Safe-Dating-Report-Final.pdf).

Hinge's privacy policy also discloses sharing safety information across Match
Group affiliates, including information about bans elsewhere that can lead to
account closure or refusal of account creation. This establishes a disclosed
cross-brand enforcement possibility. It does not prove automatic propagation,
shared backend implementation or the cause of this user's restriction.
[Hinge privacy policy, sections 3 and 6](https://hinge.co/privacy).

### Documented visibility and delivery restrictions

| State and source date | Documented behavior | Consequence for analysis |
| --- | --- | --- |
| Required age/ID checks; 2 November 2026 | Some checks block Likes, messaging and visibility. A distinct manual age-review state lets new users Like/Skip but holds their Likes; current users' Likes continue delivering. [Age Checks](https://help.hinge.co/hc/en-us/articles/42464185429651-Age-Checks-at-Hinge) | Region, new/existing account and review stage matter. Accepted submission is not delivery confirmation. |
| Recipient Comment Filter; 23 December 2025 | Harmful/custom-word comments receive no notification and enter Hidden Likes; the sender is not told. [Comment Filter](https://help.hinge.co/hc/en-us/articles/35224445606803-What-is-Comment-Filter) | A recipient/content-specific outcome does not establish account-wide suppression. |
| Profile content removal; 29 June 2026 | Discover/Standouts visibility can stop until profile requirements are restored, while matches, chat and incoming Likes remain available. Content appeals have their own states. [Content removal](https://help.hinge.co/hc/en-us/articles/43018068800531-What-Happens-When-Content-is-Removed-From-My-Profile) | Model profile completeness/moderation separately from login and messaging permission. |
| Conversation enforcement; 1 October 2026 | Human assessment can produce a warning and required educational walkthrough for minor violations, with removal for serious/repeated violations. [Hinge announcement](https://hinge.co/en-gb/newsroom/second-chance-education) | Warning, education, content action, suspension and account removal are distinct outcomes. |

These are concrete explanations for selected hidden/held behavior. Public
sources located do not establish a general account-wide shadowban mechanism or
diagnose this user's account. Native `433 → repeatRequestForbidden`, `422 → flagged`
and `403 → forbidden` remain client labels. No public primary source located binds
those codes to these product states or publishes a safe automation rate.

### Device proof, identity verification and vendor attribution

Hinge's **20 October 2026 Face Check** help describes liveness, profile-photo
comparison, age estimation and duplicate-likeness detection using retained
FaceMaps/FaceVectors, with regional rollout. This differs from optional selfie
verification and from Apple App Attest/Google Play Integrity. A mandatory identity
step in one market does not establish mandatory platform attestation on every
API call. [Hinge Face Check](https://help.hinge.co/hc/en-us/articles/45715796564243-Face-Check-Scan).

The current, undated Hinge recipient disclosure explicitly names FaceTec and
Jumio for verification, Ekata for fraud prevention, Maxmind for location/analytics,
and Accenture/Telus for safety/customer operations. It also names Twilio for phone
verification, Sendbird for chat, and AWS, Confluent, Databricks and Arize for
hosting/data/AI functions. This establishes disclosed relationships/purposes,
without allocating every API route to a vendor. The list excludes trial vendors
and affiliates; absence is not proof of no integration.
[Hinge recipient disclosure](https://hinge.co/hinge-data-recipients).

FaceTec's own statement explicitly names Hinge and describes software running
on customer servers, without FaceTec receiving end-user biometric/PII data.
Hinge's recipient chart categorizes FaceTec as a processor with identity/facial
data categories. Preserve both disclosures and their different scopes; the actual
data flow and categorization are not resolved by selecting one statement.
[FaceTec statement](https://www.facetec.com/data).

Incognia's **16 April 2026** policy describes client-configured risk decisions and
client-owned enforcement generically. No named Hinge deployment story was located;
the initialized Incognia integration in the IPA remains the stronger Hinge-specific
evidence. Cloudflare's Hyperconnect case concerns **Azar/Hakuna**; a mention of
Hinge in its parent-company portfolio cannot establish Hinge Bot Management
configuration. Captured Hinge edge headers/cookies remain the direct evidence.
[Incognia policy](https://www.incognia.com/policies/incognia-policy),
[Hyperconnect case](https://www.cloudflare.com/case-studies/hyperconnect/).

## Current rollout and retirement evidence

Match's **2 November 2026** Hinge-specific shareholder disclosure says **In Your
Orbit is in testing**. This independently corroborates the current Android
`PATCH /orbit/configuration` and `POST /orbit/drop` family without establishing
their JSON, eligibility or universal activation. The same section describes
India's September relaunch with a registration waitlist, screenshot protection,
contact blocking before profile launch and safety features. Capture priorities
should therefore include market/account/experiment context.
[Hinge section of shareholder letter](https://www.sec.gov/Archives/edgar/data/891103/000089110326000161/mtch8-k20261102ex992.htm).

Historical Sendbird cases published in **2019** and **2020** describe
Layer-to-Sendbird migration and voice/video integration respectively. Hinge's help
page, updated **26 January 2026**,
explicitly says voice/video calling was removed and distinguishes remaining Voice
Notes. Retained SDKs, the current vendor roster and old marketing do not justify
restoring calling or removed Rust Sendbird paths. Current native gRPC contracts
and traffic govern the selected chat implementation; no primary public migration
explanation was located.
[2019 case](https://get.sendbird.com/rs/047-LOL-803/images/20190409_hinge_casestudy%20%281%29.pdf),
[2020 calls case](https://get.sendbird.com/rs/047-LOL-803/images/20201130_Hinge%20Case%20Study_Calls.pdf),
[current removal notice](https://help.hinge.co/hc/en-us/articles/20650526717971-What-happened-to-the-Voice-and-Video-Calling-feature).

## Effect on the remaining implementation work

| Existing task | Research-driven refinement | Evidence still required |
| --- | --- | --- |
| M07, DTO/moderation | Keep harmful-text decisions, content actions, warnings and education separate | Actual current serializers and state transitions; no invented schemas from help text |
| M08/M10, platform and stream lifecycle | Preserve independently initialized transports/telemetry and domain/wire boundaries | Current call ownership, cancellations, reconnects and platform-specific traces |
| M09, platform proofs | Separate app/device proof from identity/age checks and edge/device-risk state | Accepted native providers and legitimate treatment-specific lifecycle captures; server verdict rules remain unknown |
| M12, permissions/region/session | Account for held delivery, visibility gates and recipient filtering when interpreting observed state | Native permission/verification responses and legitimate review transitions |
| M14, selected product families | Prioritize current verification/consent/pending state, region-specific onboarding and conditional Orbit flows | Version/account/market-specific captures; declarations are a backlog, not startup traffic |
| M13/M14, retirement | Use explicit calling removal as lifecycle evidence while preserving Voice Notes | Recheck each selected native feature; an old vendor case cannot revive a removed surface |

No new callable endpoints, runtime requests or proof generators were added from
public descriptions. The [roadmap](implementation-roadmap-2026-11-07.md) retains
15 tasks with these refinements.

Unresolved boundaries remain full backend topology, route-to-model/database
ownership, production package versions, native-chat migration rationale, enabled
risk signals/thresholds, attestation enforcement and any particular account's ban
cause. Hinge Health engineering, Tinder-only architecture, personal side-project
stacks and Sanctuary's explicitly **marketing-website** Next.js/Sanity/Vercel work
were excluded from dating-app architecture claims.
[Website scope](https://www.sanctuary.computer/work/hinge).
