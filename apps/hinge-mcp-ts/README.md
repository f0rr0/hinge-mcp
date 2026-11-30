# Hinge MCP

An unofficial server for local MCP clients on macOS and Linux. It can read your
profile, preferences, matches, and chats. Sending is disabled by default.

## Install

Use Bun 1.4.4 or later. Run these commands after the first npm release.

```sh
bun add --global @f0rr0/hinge-mcp
command -v hinge-ts-mcp
```

Use the absolute executable path in your MCP client configuration. Make Bun
available on the client's PATH.

### Build from source

Run these commands from the repository root.

```sh
bun install --frozen-lockfile
bun run --filter @f0rr0/hinge-mcp build
```

Use `apps/hinge-mcp-ts/dist/hinge-ts-mcp` as the executable. The compiled binary
includes Bun.

## Connect a client

You need your Hinge account ID and an authenticated SDK session file. Keep the
session file private.

For [Claude Desktop](https://modelcontextprotocol.io/docs/develop/connect-local-servers),
add this entry to the local MCP configuration. Replace the example paths and
account ID with your own.

```json
{
  "mcpServers": {
    "hinge-ts": {
      "command": "/path/to/hinge-ts-mcp",
      "args": ["--account", "YOUR_ACCOUNT_ID", "--session", "/path/to/hinge-session.json"]
    }
  }
}
```

[Claude Code](https://code.claude.com/docs/en/mcp#option-3-add-a-local-stdio-server)
and [Codex](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) can register the same
command from a terminal.

```sh
claude mcp add --transport stdio hinge-ts -- /path/to/hinge-ts-mcp --account YOUR_ACCOUNT_ID --session /path/to/hinge-session.json
codex mcp add hinge-ts -- /path/to/hinge-ts-mcp --account YOUR_ACCOUNT_ID --session /path/to/hinge-session.json
```

Chat and presence use port 50051 by default. Use `--chat-port 443` or
`--presence-port 443` if your environment uses port 443 for that service.

## Send a reply

Add `--enable-sends` to your MCP configuration to send replies in an existing
chat.

1. Ask your MCP client to draft a reply and save it for approval.
2. In your terminal, run the same executable you configured with
   `--account YOUR_ACCOUNT_ID approve APPROVAL_ID`. Check the recipient, message,
   and any quoted text before confirming.
3. Ask your MCP client to send the approved reply. If the conversation changed,
   review and approve a fresh draft.

If you set `--state-dir`, use the same directory for the server and terminal
commands. Use `cancel APPROVAL_ID` in place of `approve APPROVAL_ID` to withdraw
an approval before sending.

If a send is interrupted, check the chat in Hinge before running the executable
with `--account YOUR_ACCOUNT_ID reconcile APPROVAL_ID`. A Hinge acknowledgment
confirms that Hinge accepted the message. Delivery remains unknown.
