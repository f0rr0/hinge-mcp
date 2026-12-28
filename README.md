# Hinge MCP

An AI dating assistant that connects to your Hinge inbox.
Draft replies in your own voice, learn from chats that went quiet, and figure out how to ask someone out.

[Website](https://f0rr0.github.io/hinge-mcp/) · [Watch the Claude demo](https://f0rr0.github.io/hinge-mcp/#demo) · [Set up Hinge MCP](#install-and-connect)

[![Hinge MCP on Glama](https://glama.ai/mcp/servers/f0rr0/hinge-mcp/badges/score.svg)](https://glama.ai/mcp/servers/f0rr0/hinge-mcp)

[![Watch Hinge MCP open your Hinge inbox and use Discover in Claude](https://raw.githubusercontent.com/f0rr0/hinge-mcp/main/docs/claude-demo.gif)](https://f0rr0.github.io/hinge-mcp/#demo)

## What you can do

- **Learn from a quiet chat.** “Compare these three Hinge chats. Where did the conversation slow down, and what can I try next time?”
- **Draft a reply.** “Write an opener based on their profile that sounds like me.”
- **Improve your profile.** “Help me rewrite this text prompt, then save the version I pick.”
- **Ask someone out.** “Suggest a first date based on something we both brought up, then draft the invite.”
- **Review your Hinge inbox.** “Show my incoming likes and matches. Pull up the chats I pick and draft replies for me to review.”
- **Like a photo in Discover.** “Show me the current Discover profile and its first photo.”

## Install and connect

Paste the setup prompt into an agent with access to your local terminal to install and configure Hinge MCP. [Copy the setup prompt](https://f0rr0.github.io/hinge-mcp/#agent-setup)

### Claude Desktop on macOS

Open the extension with Claude Desktop and select **Install**. It bundles Bun for Apple Silicon and Intel Macs. [Download the Claude Desktop extension](https://github.com/f0rr0/hinge-mcp/releases/latest/download/hinge-mcp.mcpb)

To add the skills, upload `hinge-mcp-skills.zip` in **Customize → Plugins**. [Get the skills from the release](https://github.com/f0rr0/hinge-mcp/releases/latest)

<a id="npm-install-on-macos-or-linux"></a>

### Terminal setup

Install Bun 1.4.4 or later, then install Hinge MCP. [Install Bun](https://bun.com/docs/installation)

```sh
bun add -g hinge-mcp
```

Run the setup command for your client to register Hinge MCP and install Write Like Me, Natural Writing, Hinge Safe Use, Hinge Reply, and Hinge Profile Coach.

| Client | Setup command |
| --- | --- |
| ChatGPT Desktop | `hinge-mcp setup chatgpt` |
| Claude Code | `hinge-mcp setup claude-code` |
| Codex CLI or IDE extension | `hinge-mcp setup codex` |

Restart your client after setup. In ChatGPT Desktop, start a local chat.

<details>
<summary>Other clients and upgrades</summary>

- For other local MCP clients, run `hinge-mcp setup --print` to get the command and arguments.
- For manual Claude Desktop setup, run `hinge-mcp setup claude-desktop` and upload the ZIP it prints in **Customize → Plugins**.
- After upgrading with Bun, rerun setup for your client with the same custom Hinge options.

</details>

## Use Hinge in your client

Start a chat in your client, ask **“Sign in to Hinge”**, and follow the prompts.
To enter your codes in the terminal, run `hinge-mcp login`.

If Hinge rejects SMS verification with HTTP 401, check the number and the latest
SMS for that sign-in. An email code is only needed when Hinge requests one.
If the problem continues, check the Hinge app. Keep your number, verification
codes and session file private when reporting the error.

If a chat is unavailable, you can ask for feedback using a redacted excerpt.
Drafts stay unsent until you ask to send specific text to a specific match.
Hinge MCP rechecks the conversation before sending.

If a send is interrupted, check the chat in Hinge before using
`hinge-mcp reconcile SEND_ID`.
Pass the same custom `--session` or `--state-dir` paths to setup and any
terminal commands.

## TypeScript SDK

Install the TypeScript SDK with Bun.

```sh
bun add hinge-sdk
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

Hinge MCP is an independent, unofficial integration.

## License

Hinge MCP and the SDK are source-available under [PolyForm Shield 1.0.0](https://github.com/f0rr0/hinge-mcp/blob/main/LICENSE). You can use and modify the software for noncompeting purposes. The license restricts using it to provide a competing product, including a free one.

[Contributing](https://github.com/f0rr0/hinge-mcp/blob/main/CONTRIBUTING.md)
