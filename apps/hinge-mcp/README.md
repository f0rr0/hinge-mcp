# hinge-mcp

An unofficial local MCP server for Hinge on macOS and Linux. Read your profile,
matches, and chats, and send replies you approve.

## Install

The npm-installed command needs Bun 1.4.4+ on your PATH.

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

## Sign in

Run this command in your terminal.

```sh
hinge-mcp login
```

Enter the phone number on your existing Hinge account, including its country
code, and then the SMS code. The command saves a private session at
`~/.config/hinge-mcp/session.json`. If your session expires, run `hinge-mcp login`
again and reconnect your MCP client. Complete any additional verification in
the Hinge app.
[Hinge sign-in help](https://help.hinge.co/hc/en-us/articles/360011195954-Why-Can-t-I-Login)

## Connect a client

Add this entry to Claude Desktop's local MCP configuration. Replace the path
with the output of `command -v hinge-mcp` or the path to your compiled executable.
[Claude Desktop configuration](https://modelcontextprotocol.io/docs/develop/connect-local-servers)

```json
{
  "mcpServers": {
    "hinge-mcp": {
      "command": "/path/to/hinge-mcp"
    }
  }
}
```

For Claude Code or Codex, register the same executable from your terminal.
[Claude Code configuration](https://code.claude.com/docs/en/mcp#option-3-add-a-local-stdio-server)
[Codex configuration](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)

```sh
claude mcp add --transport stdio hinge-mcp -- /path/to/hinge-mcp
codex mcp add hinge-mcp -- /path/to/hinge-mcp
```

## Send a reply

1. Ask your MCP client to draft a reply for approval.
2. Run `hinge-mcp approve APPROVAL_ID` in your terminal. Check the recipient,
   text, and any quotes before confirming.
3. Ask your MCP client to send the approved reply. If the chat changed, approve
   a fresh draft.

Use `cancel APPROVAL_ID` to withdraw an approval before sending. If a send is
interrupted, check the chat in Hinge before running `reconcile APPROVAL_ID`.
If you use `--session` or `--state-dir`, pass the same paths to the server and
the approval commands.
