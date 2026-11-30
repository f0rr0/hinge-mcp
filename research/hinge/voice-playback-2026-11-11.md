# Protected voice-note playback

Checked on 11 November 2026 against the authorized account's cached media and
the inspected native Android request/response definitions.

## Cause and correction

Profile voice prompts and chat recordings have different delivery contracts.
All four cached profile prompt URLs returned HTTP 206 with `audio/aac` during
small range reads. Chat attachments use the native `Secure_Voice` discriminator;
their retained `FileContent.url` points at unsigned authenticated media. A direct
read reproduced HTTP 404. That response does not establish that the audio was
deleted or the conversation ended.

The inspected native `VoiceNoteUrlRequest` sends exactly `subjectId` and `cdnId`
to `POST /cdn/v1/token/connection-asset-url`. `VoiceNoteUrlResponse` supplies
`url`. This contract was already recorded in the
[Android chat analysis](android-chat-contracts-2026-11-06.md#voice-upload-dependencies)
and [iOS chat analysis](ipa-chat-contracts-2026-11-07.md).

The SDK now exposes `client.chat().voice_note_url(peer_id, cdn_id)`. It makes
one authorization request and retains the exact returned playback URL, allowing
only the native HTTPS media origin. It adds no fallback URL construction,
extension guessing, automatic retry or chat activity. The HTTP debug logger
omits the response body for this endpoint because it contains a bearer URL.

The Hinge MCP's `get_voice_note_url` takes exact `conversation_id` and
`message_id`, resolves the current peer and native CDN ID from the same account's
cached message, and returns a fresh URL. It rejects non-voice messages, unknown
senders, foreign message/conversation references and removed/frozen/ended chats.
It leaves chat evidence and the archive unchanged and does not cache signed URLs.
Callers fetch the returned URL unchanged; obtaining bytes does not establish
listening or transcription. The Hinge skill and tool guide document that flow.

## Verification

- One received recording and one sent recording were authorized through the
  actual SDK endpoint and fully downloaded: both **HTTP 200, `audio/aac`**,
  respectively 52,811 and 63,534 bytes.
- Local media inspection recognized AAC, 44.1 kHz, two channels in both files.
  These are media-validation results, not a claim that their contents were reviewed.
- The live check used a private copy of the existing session with its account and
  device identity retained. No archive lock was bypassed and no original session,
  archive, message, receipt or presence state was changed by the check.
- Offline tests cover the exact native request, no fallback/retry after refusal,
  unsafe URL rejection, selected-message/account binding, unchanged archive and
  absence of chat/presence calls. SDK/MCP tests passed; generated API reference,
  Clippy and skill validation were also checked.

Playback credentials expire. Removed or inaccessible media can still fail, and
this pass did not download every retained chat recording. The signed URL
resolver is read-only authorization; uploading voice notes and server-side
transcription remain separate, unimplemented operations.
