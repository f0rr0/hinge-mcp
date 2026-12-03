import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { strFromU8, unzipSync } from "fflate";
import { exportSkills, registerClaudeDesktop } from "../src/setup";

const entry = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const setupModule = new URL("../src/setup.ts", import.meta.url).href;
const skillNames = [
  "hinge-mcp",
  "hinge-safe-use",
  "write-like-me",
  "natural-writing",
  "hinge-reply",
  "hinge-profile-coach",
];
const sourceSkill = (name: string) =>
  readFileSync(new URL(`../skills/${name}/SKILL.md`, import.meta.url), "utf8");

test("Claude Desktop plugin exports all Hinge skills alongside the license", async () => {
  const directory = mkdtempSync(join(tmpdir(), "hinge-setup-skill-"));
  const archive = join(directory, "hinge-mcp-skills.zip");
  try {
    await exportSkills(archive);
    const files = unzipSync(readFileSync(archive));
    const manifest = files[".claude-plugin/plugin.json"];
    expect(manifest && JSON.parse(strFromU8(manifest)).name).toBe("hinge-mcp-skills");
    for (const name of skillNames) {
      const file = files[`skills/${name}/SKILL.md`];
      expect(file && strFromU8(file)).toBe(sourceSkill(name));
    }
    for (const path of ["LICENSE", "NOTICE", "licenses/LICENSE-APACHE", "licenses/LICENSE-MIT"]) {
      const file = files[path];
      expect(file && strFromU8(file)).toBe(
        readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8"),
      );
    }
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

test("setup adds missing skills to local CLIs and preserves customized skills", async () => {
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
      const skillPath = join(skillRoot, "skills", "hinge-mcp", "SKILL.md");
      mkdirSync(dirname(skillPath), { recursive: true });
      writeFileSync(skillPath, "Existing skill");
      expect(await run(name)).toContain("Added to");
      const registered = readFileSync(file, "utf8");
      const args = registered.trimEnd().split("\n");
      expect(args.slice(0, expected.length)).toEqual([...expected]);
      expect(isAbsolute(args[expected.length] ?? "")).toBe(true);
      expect(args).toContain(entry);
      expect(args.slice(-2)).toEqual(["--session", session]);
      for (const skill of skillNames.slice(1)) {
        expect(readFileSync(join(skillRoot, "skills", skill, "SKILL.md"), "utf8")).toBe(
          sourceSkill(skill),
        );
      }
      const second = await run(name === "codex" ? "chatgpt" : name);
      expect(second).toContain(
        `Already configured in ${name === "codex" ? "ChatGPT Desktop" : "Claude Code"}.`,
      );
      expect(second).toContain("Hinge skills already present");
      expect(readFileSync(skillPath, "utf8")).toBe("Existing skill");
      expect(readFileSync(file, "utf8")).toBe(registered);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
