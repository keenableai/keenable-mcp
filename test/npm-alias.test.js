// Published keenable-mcp aliases (npm/keenable-mcp) take @keenable/mcp@latest
// and import this fixed path from it. It must keep starting the bridge in the
// packed package, wherever `bin` points: don't change it to match a move.

import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const PUBLISHED_LAUNCHER = 'import "@keenable/mcp/src/index.js";\n';
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const aliasDir = join(root, "npm", "keenable-mcp");

function installPacked(work) {
  const shell = process.platform === "win32";
  const [{ files }] = JSON.parse(
    execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: root, encoding: "utf8", shell }),
  );
  const pkg = join(work, "node_modules", "@keenable", "mcp");
  for (const { path } of files) cpSync(join(root, path), join(pkg, path));
  symlinkSync(join(root, "node_modules"), join(pkg, "node_modules"), "junction");
}

async function serverName(launcher) {
  const child = spawn(process.execPath, [launcher], {
    env: { ...process.env, KEENABLE_MCP_URL: "http://127.0.0.1:9/mcp", KEENABLE_API_KEY: "" },
    stdio: ["pipe", "pipe", "ignore"],
  });
  try {
    child.stdin.on("error", () => {});
    child.stdin.write(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } },
      }) + "\n",
    );
    for await (const line of createInterface({ input: child.stdout })) return JSON.parse(line).result.serverInfo.name;
    return undefined;
  } finally {
    const closed = new Promise((resolve) => child.once("close", resolve));
    if (child.exitCode === null && child.kill()) await closed;
  }
}

test("published and in-tree keenable-mcp aliases start the packed bridge", async () => {
  const work = mkdtempSync(join(tmpdir(), "npm-alias-"));
  try {
    installPacked(work);
    writeFileSync(join(work, "published.mjs"), PUBLISHED_LAUNCHER);
    const alias = join(work, "node_modules", "keenable-mcp");
    mkdirSync(alias);
    cpSync(aliasDir, alias, { recursive: true });
    const { bin, dependencies } = JSON.parse(readFileSync(join(aliasDir, "package.json"), "utf8"));
    assert.deepEqual(dependencies, { "@keenable/mcp": "latest" });
    for (const launcher of [join(work, "published.mjs"), join(alias, bin["keenable-mcp"])]) {
      assert.equal(await serverName(launcher), "keenable-web-search", launcher);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
