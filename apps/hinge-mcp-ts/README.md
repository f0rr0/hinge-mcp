# Hinge TypeScript MCP

A local stdio server on [`@f0rr0/hinge`](https://www.npmjs.com/package/@f0rr0/hinge) for macOS
and Linux. It reads your profile, preferences, matches, matched profiles, and
native chat pages. The server defaults to read-only and loads the configured SDK
session on the first account call. Use a private, unexpired TypeScript SDK session
file and the exact Hinge identity. Keep this instance on its own session and
state paths when running alongside another client.

## Install in a local harness

After the npm release, run the MCP through Bun 1.4.4 or later.

```sh
bunx --package @f0rr0/hinge-mcp hinge-ts-mcp --help
```

To install a persistent executable on your PATH, use
`bun add --global @f0rr0/hinge-mcp`. In a harness configuration, use the absolute
path printed by `command -v hinge-ts-mcp` and make Bun available on the harness's
PATH.

Build from the repository root. The compiled executable includes Bun and its
dependencies. It can be launched directly by the host.

```sh
bun install --frozen-lockfile
bun run --filter @f0rr0/hinge-mcp build
apps/hinge-mcp-ts/dist/hinge-ts-mcp --help
```

Use an absolute command and absolute session path. In Claude Desktop, add this
entry to the local server configuration. [Claude Desktop setup](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop)

```json
{
  "mcpServers": {
    "hinge-ts": {
      "command": "/absolute/checkout/apps/hinge-mcp-ts/dist/hinge-ts-mcp",
      "args": ["--account", "ACCOUNT_ID", "--session", "/private/hinge-ts/session.json"]
    }
  }
}
```

Claude Code and local Codex can register the same executable and arguments from
the terminal. [Claude Code MCP](https://code.claude.com/docs/en/mcp#option-3-add-a-local-stdio-server) · [Codex MCP](https://learn.chatgpt.com/docs/extend/mcp)

```sh
claude mcp add --transport stdio hinge-ts -- /absolute/path/hinge-ts-mcp --account ACCOUNT_ID --session /private/hinge-ts/session.json
codex mcp add hinge-ts -- /absolute/path/hinge-ts-mcp --account ACCOUNT_ID --session /private/hinge-ts/session.json
```

For source development, use an absolute Bun executable with arguments
`--no-env-file`, the absolute `src/cli.ts` path, and the same server flags.
Add `--chat-port 443` or `--presence-port 443` only when that port is known for
the corresponding native service. Both default to `50051`.

ChatGPT web custom MCP connections require a compatible HTTP endpoint or a
Secure MCP Tunnel. This executable serves local stdio. [ChatGPT custom MCP connections](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)

## Review and send

Add `--enable-sends` to the server command to expose the send queue tools.

1. Read the exact chat with `get_conversation_context`. Pass its fresh
   `context_id` and one to four bubbles to `prepare_send`. Include the exact
   `quote_id` for each quoted bubble and `valid_until` for dated wording.
2. In your own terminal, run
   `hinge-ts-mcp --account ACCOUNT_ID approve APPROVAL_ID`. Review the fixed
   recipient, conversation, text, and quote targets, then enter the confirmation.
   Use `cancel APPROVAL_ID` to withdraw a draft or queued approval.
3. The host calls `get_send_queue` and then `send_approved` with the approved ID.
   The server rechecks the native match and chat head, commits the attempt before
   dispatch, and advances to the next bubble only after saving an acknowledgment.

The private account-bound journal lives at
`~/.local/state/hinge-ts-mcp/ACCOUNT_ID`. If you use `--state-dir`, pass the same
absolute path to the server and approval commands. This queue is separate from
the dating dashboard. Approval expires after at most 30 minutes. An edited or
new chat head requires a fresh draft. A new recipient must wait at least 60
seconds after the last attempt for a different recipient.

`get_send_status` shows saved acknowledgments. After an interruption or an
unconfirmed result, check the exact thread in Hinge before running
`hinge-ts-mcp --account ACCOUNT_ID reconcile APPROVAL_ID` in your terminal.
Reconciliation clears the local queue pause and keeps the attempt and any
confirmed bubbles. Restart this instance after a provider failure. An attempted
approval can never send again. Native acknowledgments report acceptance by Hinge.

Send tools require an existing active native chat. Older pages use the
`next_before` cursor, and quote targets must be present on the current head page.
Native lookup for a selected chat is bounded to ten conversation pages.
