# hinge-mcp

An unofficial local MCP server for Hinge on macOS and Linux. Read your profile,
matches, and chats. The server starts read-only.

## Install

Install from npm after the first release. The installed command needs Bun 1.4.4+
on your PATH.

```sh
npm install -g hinge-mcp
command -v hinge-mcp
```

### Build from source

With Node.js 22+ and Bun 1.4.4+ installed, run these commands from the repository
root.

```sh
bun install --frozen-lockfile
bun run build
```

Use `apps/hinge-mcp/dist/hinge-mcp` as the standalone executable.

## Connect a client

Use your Hinge account ID, a private authenticated SDK session file, and the
absolute path to the executable.

For [Claude Desktop](https://modelcontextprotocol.io/docs/develop/connect-local-servers),
add this entry to your local MCP configuration.

```json
{
  "mcpServers": {
    "hinge-mcp": {
      "command": "/path/to/hinge-mcp",
      "args": ["--account", "YOUR_ACCOUNT_ID", "--session", "/path/to/hinge-session.json"]
    }
  }
}
```

For [Claude Code](https://code.claude.com/docs/en/mcp#option-3-add-a-local-stdio-server)
or [Codex](https://learn.chatgpt.com/docs/extend/mcp?surface=cli), register the
same command from your terminal.

```sh
claude mcp add --transport stdio hinge-mcp -- /path/to/hinge-mcp --account YOUR_ACCOUNT_ID --session /path/to/hinge-session.json
codex mcp add hinge-mcp -- /path/to/hinge-mcp --account YOUR_ACCOUNT_ID --session /path/to/hinge-session.json
```

## Send a reply

Add `--enable-sends` to the server arguments to send replies in existing chats.

1. Ask your MCP client to draft a reply for approval.
2. Run `/path/to/hinge-mcp --account YOUR_ACCOUNT_ID approve APPROVAL_ID` in
   your terminal. Check the recipient, text, and any quotes before confirming.
3. Ask your MCP client to send the approved reply. If the chat changed, approve
   a fresh draft.

Use `cancel APPROVAL_ID` to withdraw an approval before sending. If a send is
interrupted, check the chat in Hinge before running `reconcile APPROVAL_ID`.
If you set `--state-dir`, pass the same directory to the server and terminal
commands.
