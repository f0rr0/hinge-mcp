import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { accessSync, constants, existsSync, statSync } from "node:fs";
import { access, link, lstat, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { delimiter, dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { strToU8, zipSync } from "fflate";
import license from "../../../LICENSE" with { type: "text" };
import apache from "../../../licenses/LICENSE-APACHE" with { type: "text" };
import mit from "../../../licenses/LICENSE-MIT" with { type: "text" };
import notice from "../../../NOTICE" with { type: "text" };
import { version } from "../package.json";
import hingeMcp from "../skills/hinge-mcp/SKILL.md" with { type: "text" };
import profileCoach from "../skills/hinge-profile-coach/SKILL.md" with { type: "text" };
import reply from "../skills/hinge-reply/SKILL.md" with { type: "text" };
import safeUse from "../skills/hinge-safe-use/SKILL.md" with { type: "text" };
import naturalWriting from "../skills/natural-writing/SKILL.md" with { type: "text" };
import writeLikeMe from "../skills/write-like-me/SKILL.md" with { type: "text" };
import { HingeMcpError } from "./store";

const name = "hinge-mcp";
const skills = {
  [name]: hingeMcp,
  "hinge-safe-use": safeUse,
  "write-like-me": writeLikeMe,
  "natural-writing": naturalWriting,
  "hinge-reply": reply,
  "hinge-profile-coach": profileCoach,
};
type Server = { command: string; args: string[] };
type Result = "added" | "existing";

async function installSkill(path: string, content: string): Promise<Result> {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  const temporary = `${path}.${randomUUID()}.tmp`;
  await writeFile(temporary, content, { flag: "wx", mode: 0o600 });
  try {
    await link(temporary, path);
    return "added";
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") return "existing";
    throw error;
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function exportSkills(path: string): Promise<void> {
  const files: Record<string, Uint8Array> = {
    LICENSE: strToU8(license),
    NOTICE: strToU8(notice),
    "licenses/LICENSE-APACHE": strToU8(apache),
    "licenses/LICENSE-MIT": strToU8(mit),
    ".claude-plugin/plugin.json": strToU8(
      JSON.stringify({
        name: "hinge-mcp-skills",
        version,
        description: "Hinge safe use, voice, reply, and profile coaching skills",
      }),
    ),
  };
  for (const [skill, content] of Object.entries(skills)) {
    files[`skills/${skill}/SKILL.md`] = strToU8(content);
  }
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  const temporary = `${path}.${randomUUID()}.tmp`;
  await writeFile(temporary, zipSync(files), {
    flag: "wx",
    mode: 0o600,
  });
  try {
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readDesktopConfig(path: string): Promise<string | undefined> {
  try {
    const file = await lstat(path);
    if (!file.isFile() || file.uid !== process.getuid?.() || file.nlink !== 1)
      throw new HingeMcpError("Claude Desktop settings must be a regular file owned by you");
    return await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

export async function registerClaudeDesktop(path: string, server: Server): Promise<Result> {
  const before = await readDesktopConfig(path);
  let config: unknown;
  try {
    config = JSON.parse(before ?? "{}");
  } catch {
    throw new HingeMcpError("Edit the invalid JSON in Claude Desktop settings and rerun setup");
  }
  if (!object(config) || (config.mcpServers !== undefined && !object(config.mcpServers)))
    throw new HingeMcpError("Check the mcpServers object in Claude Desktop settings");
  const servers = config.mcpServers ?? {};
  if (Object.hasOwn(servers, name)) return "existing";

  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  const temporary = `${path}.${randomUUID()}.tmp`;
  const updated = { ...config, mcpServers: { ...servers, [name]: server } };
  await writeFile(temporary, `${JSON.stringify(updated, null, 2)}\n`, {
    flag: "wx",
    mode: 0o600,
  });
  try {
    if (before === undefined) {
      await link(temporary, path);
    } else {
      if ((await readDesktopConfig(path)) !== before)
        throw new HingeMcpError(
          "Claude Desktop settings changed. Quit Claude Desktop and rerun setup",
        );
      await rename(temporary, path);
    }
  } finally {
    await rm(temporary, { force: true });
  }
  return "added";
}

function run(executable: string, args: string[]) {
  return spawnSync(executable, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 15_000,
  });
}

function registerCodex(executable: string, command: string[]): Result {
  const listed = run(executable, ["mcp", "list", "--json"]);
  let entries: unknown;
  if (listed.status === 0) {
    try {
      entries = JSON.parse(listed.stdout);
    } catch {
      // A failed listing cannot establish that the name is available.
    }
  }
  if (
    !Array.isArray(entries) ||
    !entries.every((row) => object(row) && typeof row.name === "string")
  )
    throw new HingeMcpError("Run codex mcp list --json to check your Codex settings");
  if (entries.some((entry) => entry.name === name)) return "existing";
  if (run(executable, ["mcp", "add", name, "--", ...command]).status !== 0)
    throw new HingeMcpError("Codex could not add the server. Check your Codex MCP settings");
  return "added";
}

function registerClaudeCode(executable: string, command: string[]): Result {
  const result = run(executable, [
    "mcp",
    "add",
    "--scope",
    "user",
    "--transport",
    "stdio",
    name,
    "--",
    ...command,
  ]);
  if (result.status === 0) return "added";
  if (
    [result.stdout, result.stderr].some((output) =>
      output?.includes(`MCP server ${name} already exists`),
    )
  )
    return "existing";
  throw new HingeMcpError(
    "Claude Code could not add the server. Check your Claude Code MCP settings",
  );
}

function findExecutable(name: string) {
  for (const dir of process.env.PATH?.split(delimiter) ?? []) {
    const path = resolve(dir, name);
    try {
      accessSync(path, constants.X_OK);
      if (statSync(path).isFile()) return path;
    } catch {
      // Continue through PATH if this entry is missing or cannot be executed.
    }
  }
}

async function findCodex(appDirs: string[]) {
  const cli = findExecutable("codex");
  if (cli) return cli;
  for (const dir of appDirs) {
    for (const relative of [
      "ChatGPT.app/Contents/Resources/codex-cli/bin/codex",
      "Codex.app/Contents/Resources/codex",
    ]) {
      const path = join(dir, relative);
      if (
        await access(path, constants.X_OK).then(
          () => true,
          () => false,
        )
      )
        return path;
    }
  }
}

export async function setup(args: string[], target?: string, print?: boolean, home = homedir()) {
  const bun = Boolean(process.versions.bun);
  const entry = import.meta.url.endsWith(".ts")
    ? new URL("./cli.ts", import.meta.url)
    : import.meta.url;
  const runtimeArgs =
    bun && Bun.main.startsWith("/$bunfs/")
      ? []
      : [...(bun ? ["--no-env-file"] : []), fileURLToPath(entry)];
  const server = {
    command: process.execPath,
    args: [...runtimeArgs, ...args],
  };
  const printConfig = () =>
    console.log(JSON.stringify({ mcpServers: { [name]: server } }, null, 2));
  if (print) return printConfig();

  const mac = process.platform === "darwin";
  const appDirs = mac ? ["/Applications", join(home, "Applications")] : [];
  const xdg = process.env.XDG_CONFIG_HOME;
  const desktop = join(
    mac
      ? join(home, "Library", "Application Support")
      : xdg && isAbsolute(xdg)
        ? xdg
        : join(home, ".config"),
    "Claude",
    "claude_desktop_config.json",
  );
  const codex = await findCodex(appDirs);
  const claude = findExecutable("claude");
  const hasDesktop =
    existsSync(desktop) ||
    appDirs.some((dir) => existsSync(join(dir, "Claude.app"))) ||
    Boolean(findExecutable("claude-desktop"));
  const command = [server.command, ...server.args];
  const clients = [
    {
      key: "codex",
      label: target === "chatgpt" ? "ChatGPT Desktop" : "Codex and ChatGPT Desktop",
      add: codex ? () => registerCodex(codex, command) : undefined,
      skillDirectory: join(home, ".agents", "skills"),
    },
    {
      key: "claude-code",
      label: "Claude Code",
      add: claude ? () => registerClaudeCode(claude, command) : undefined,
      skillDirectory: join(process.env.CLAUDE_CONFIG_DIR || join(home, ".claude"), "skills"),
    },
    {
      key: "claude-desktop",
      label: "Claude Desktop",
      add: hasDesktop ? () => registerClaudeDesktop(desktop, server) : undefined,
    },
  ];
  const key = target === "chatgpt" ? "codex" : target;
  const selected = clients.filter((client) =>
    key === undefined ? client.add : client.key === key,
  );
  if (!selected.length && key !== undefined)
    throw new HingeMcpError("Choose chatgpt, codex, claude-code, or claude-desktop");
  if (!selected.length) {
    console.log("No supported client detected. Copy this configuration to your local MCP client.");
    return printConfig();
  }

  for (const client of selected) {
    try {
      if (!client.add)
        throw new HingeMcpError("Client unavailable. Use hinge-mcp setup --print for manual setup");
      const status = await client.add();
      console.log(
        status === "added"
          ? `Added to ${client.label}. Restart the client to load it.`
          : `Already configured in ${client.label}.`,
      );
      if (client.skillDirectory) {
        let added = 0;
        for (const [skill, content] of Object.entries(skills)) {
          const path = join(client.skillDirectory, skill, "SKILL.md");
          if ((await installSkill(path, content)) === "added") added++;
        }
        console.log(added ? "Installed Hinge skills." : "Hinge skills already present.");
      } else {
        const archive = join(home, ".config", name, "hinge-mcp-skills.zip");
        await exportSkills(archive);
        console.log(
          `Upload the Hinge skills in Claude Desktop under Customize → Plugins: ${archive}`,
        );
      }
    } catch (error) {
      console.error(
        `${client.label}: ${error instanceof HingeMcpError ? error.message : "Could not finish setup. Check that your MCP settings and skill directories are writable."}`,
      );
      process.exitCode = 1;
    }
  }
}
