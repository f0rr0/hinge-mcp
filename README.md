# Hinge MCP

An open-source AI dating assistant for Hinge. Get a second opinion on a
reply, review chats that went quiet, or work out how to ask someone out
using your Hinge context in Claude or ChatGPT. This is an unofficial
integration.

[Watch the demo](https://f0rr0.github.io/hinge-mcp/watch/) · [Set it up](#install-and-connect)

[![Hinge MCP on Glama](https://glama.ai/mcp/servers/f0rr0/hinge-mcp/badges/score.svg)](https://glama.ai/mcp/servers/f0rr0/hinge-mcp)

[![A sample Hinge conversation review and one change to try](docs/media/share.jpg)](https://f0rr0.github.io/hinge-mcp/watch/)

## Install and connect

[Copy the setup prompt](https://f0rr0.github.io/hinge-mcp/#agent-setup) to let a coding agent with local terminal access install and configure Hinge MCP.

### Claude Desktop on macOS

[Download the Claude Desktop extension](https://github.com/f0rr0/hinge-mcp/releases/latest/download/hinge-mcp.mcpb), open it with Claude Desktop, and select **Install**. The bundle works on Apple Silicon and Intel Macs. [Install from Claude Desktop settings](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop)

### npm install on macOS or Linux

Use Node.js 22.13 or later and a Hinge MCP release newer than v1.1.0. [Install Node.js](https://nodejs.org/en/download)

**Codex**, including the ChatGPT desktop app and IDE extension

```sh
npm install -g 'hinge-mcp@>1.1.0' && hinge-mcp setup codex
```

**Claude Code**

```sh
npm install -g 'hinge-mcp@>1.1.0' && hinge-mcp setup claude-code
```

Restart your client after setup. The command registers the server and installs the Hinge skill.

For other local MCP clients, install the npm package and run
`hinge-mcp setup --print` to get the command and arguments.
To configure Claude Desktop from the npm package, run `hinge-mcp setup claude-desktop`
after installation and upload the skill ZIP it prints under **Plugins → Add → Upload plugin**.

If an existing Hinge MCP entry launches Bun, update that entry with the
configuration from `hinge-mcp setup --print`. Pass any custom Hinge options
from the old entry to that command.

## Use Hinge in your client

Ask “Sign in to Hinge” and provide your phone number with its country code.
Enter the SMS code when asked. Hinge may also ask for an email code.

Try one of these in your AI client:

- “Does this reply sound like me? Keep my point and give me one shorter version.”
- “Compare these three Hinge chats. Where did the conversation slow down, and what can I try next time?”
- “Use something we both brought up to suggest a first date and draft a low-pressure invite.”
- “Show my incoming likes and matches. Pull up the chats I select and draft replies for my review.”

If a chat is unavailable, you can ask for feedback using a redacted excerpt.
When you’re happy with a draft, tell your client the exact text and match.
The server rechecks the conversation before sending.

If a send is interrupted, check the chat in Hinge before using
`hinge-mcp reconcile SEND_ID`. To sign in without entering codes in chat,
use `hinge-mcp login` in your terminal.
Pass the same custom `--session` or `--state-dir` paths to setup and any
terminal commands.

## TypeScript SDK

`hinge-sdk` is the supported TypeScript client and runs on Node.js 22+ and Bun.

```sh
npm install hinge-sdk
```

Use the private session saved by Hinge MCP sign-in, or call `signInWithSms`
with your own SMS and email code prompts.

```ts
import { homedir } from "node:os";
import { join } from "node:path";
import { HingeClient, loadSession } from "hinge-sdk";

const session = await loadSession(join(homedir(), ".config", "hinge-mcp", "session.json"));
const hinge = new HingeClient({ session });

try {
  const { data } = await hinge.read("listConnections");
  console.log(data.connections.length);
} finally {
  hinge.close();
}
```

Use `hinge.chat` for chat operations. SDK writes require `confirm: true`.
The OpenAPI contract is also available as `hinge-sdk/openapi.json`.
[SDK API reference](https://f0rr0.github.io/hinge-mcp/api.html)

[Contributing](https://github.com/f0rr0/hinge-mcp/blob/main/CONTRIBUTING.md) · [MIT](https://github.com/f0rr0/hinge-mcp/blob/main/LICENSE-MIT) or [Apache-2.0](https://github.com/f0rr0/hinge-mcp/blob/main/LICENSE-APACHE)
