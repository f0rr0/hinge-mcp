import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { strFromU8, unzipSync } from "fflate";
import skill from "../skills/hinge-mcp/SKILL.md" with { type: "text" };
import { exportSkill, registerClaudeDesktop } from "../src/setup";

const entry = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const setupModule = new URL("../src/setup.ts", import.meta.url).href;

test("Claude Desktop skill export contains the packaged skill and nothing else", async () => {
  const directory = mkdtempSync(join(tmpdir(), "hinge-setup-skill-"));
  const archive = join(directory, "hinge-mcp-skill.zip");
  try {
    await exportSkill(archive);
    const files = unzipSync(readFileSync(archive));
    expect(Object.keys(files).filter((path) => !path.endsWith("/"))).toEqual([
      "hinge-mcp/SKILL.md",
    ]);
    const contents = files["hinge-mcp/SKILL.md"];
    expect(contents && strFromU8(contents)).toBe(skill);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("Claude Desktop setup merges settings and preserves existing and invalid files", async () => {
  const directory = mkdtempSync(join(tmpdir(), "hinge-setup-desktop-"));
  const file = join(directory, "claude_desktop_config.json");
  const existing = { preferences: { theme: "dark" }, mcpServers: { other: { command: "other" } } };
  const server = { command: "/bin/hinge-mcp", args: [] };
  try {
    writeFileSync(file, JSON.stringify(existing));
    expect(await registerClaudeDesktop(file, server)).toBe("added");
    const configured = readFileSync(file, "utf8");
    expect(JSON.parse(configured)).toEqual({
      ...existing,
      mcpServers: { ...existing.mcpServers, "hinge-mcp": server },
    });
    expect(await registerClaudeDesktop(file, { ...server, command: "/different" })).toBe(
      "existing",
    );
    expect(readFileSync(file, "utf8")).toBe(configured);

    writeFileSync(file, "{");
    await expect(registerClaudeDesktop(file, server)).rejects.toThrow("invalid JSON");
    expect(readFileSync(file, "utf8")).toBe("{");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("setup registers local CLIs and installs their skill without replacing existing files", async () => {
  const directory = mkdtempSync(join(tmpdir(), "hinge-setup-cli-"));
  const codexArgs = join(directory, "codex-args");
  const claudeArgs = join(directory, "claude-args");
  const session = join(directory, "session.json");
  const claudeConfig = join(directory, "claude-config");
  try {
    writeFileSync(
      join(directory, "codex"),
      `#!/bin/sh
if [ "$*" = 'mcp list --json' ]; then
  if [ -f "$HINGE_SETUP_CODEX_ARGS" ]; then echo '[{"name":"hinge-mcp"}]'; else echo '[]'; fi
else
  printf '%s\\n' "$@" >> "$HINGE_SETUP_CODEX_ARGS"
fi
`,
      { mode: 0o700 },
    );
    writeFileSync(
      join(directory, "claude"),
      `#!/bin/sh
if [ -f "$HINGE_SETUP_CLAUDE_ARGS" ]; then
  echo 'MCP server hinge-mcp already exists in user config' >&2
  exit 1
fi
printf '%s\\n' "$@" > "$HINGE_SETUP_CLAUDE_ARGS"
`,
      { mode: 0o700 },
    );
    async function run(target: string) {
      const child = Bun.spawn(
        [
          process.execPath,
          "--no-env-file",
          "-e",
          `import { setup } from ${JSON.stringify(setupModule)};
            await setup(["--session", ${JSON.stringify(session)}], ${JSON.stringify(target)}, false, process.cwd());`,
        ],
        {
          cwd: directory,
          env: {
            ...process.env,
            PATH: `${directory}:${process.env.PATH}`,
            CLAUDE_CONFIG_DIR: claudeConfig,
            HINGE_SETUP_CODEX_ARGS: codexArgs,
            HINGE_SETUP_CLAUDE_ARGS: claudeArgs,
          },
          stdout: "pipe",
          stderr: "pipe",
        },
      );
      expect(await child.exited).toBe(0);
      return new Response(child.stdout).text();
    }
    for (const [name, file, expected, skillRoot] of [
      ["codex", codexArgs, ["mcp", "add", "hinge-mcp", "--"], join(directory, ".agents")],
      [
        "claude-code",
        claudeArgs,
        ["mcp", "add", "--scope", "user", "--transport", "stdio", "hinge-mcp", "--"],
        claudeConfig,
      ],
    ] as const) {
      expect(await run(name)).toContain("Added to");
      const registered = readFileSync(file, "utf8");
      const args = registered.trimEnd().split("\n");
      expect(args.slice(0, expected.length)).toEqual([...expected]);
      expect(isAbsolute(args[expected.length] ?? "")).toBe(true);
      expect(args).toContain(entry);
      expect(args.slice(-2)).toEqual(["--session", session]);
      const skillPath = join(skillRoot, "skills", "hinge-mcp", "SKILL.md");
      expect(readFileSync(skillPath, "utf8")).toBe(skill);
      writeFileSync(skillPath, "Existing skill");
      const second = await run(name === "codex" ? "chatgpt" : name);
      expect(second).toContain(
        `Already configured in ${name === "codex" ? "ChatGPT Desktop" : "Claude Code"}.`,
      );
      expect(second).toContain("Hinge skill already present");
      expect(readFileSync(skillPath, "utf8")).toBe("Existing skill");
      expect(readFileSync(file, "utf8")).toBe(registered);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
