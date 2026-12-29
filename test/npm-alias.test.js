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
// Longer than the bridge's own 10 s limit for reaching the hosted server.
const START_TIMEOUT_MS = 15_000;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const aliasDir = join(root, "npm", "keenable-mcp");

function installPacked(work) {
  const shell = process.platform === "win32";
  const [{ name, files }] = JSON.parse(
    execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: root, encoding: "utf8", shell }),
  );
  const pkg = join(work, "node_modules", ...name.split("/"));
  for (const { path } of files) cpSync(join(root, path), join(pkg, path));
  symlinkSync(join(root, "node_modules"), join(pkg, "node_modules"), "junction");
}

async function serverName(launcher) {
  const child = spawn(process.execPath, [launcher], {
    env: { ...process.env, KEENABLE_MCP_URL: "http://127.0.0.1:9/mcp", KEENABLE_API_KEY: "" },
    stdio: ["pipe", "pipe", "ignore"],
  });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    child.kill("SIGKILL");
  }, START_TIMEOUT_MS);
  const closed = new Promise((resolve) => child.once("close", resolve));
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
    throw new Error(`${launcher} ${timedOut ? "did not answer initialize in time" : "exited without an answer"}`);
  } finally {
    clearTimeout(timer);
    child.kill("SIGKILL");
    await closed;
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
    const main = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    assert.deepEqual(dependencies, { [main.name]: "latest" });
    assert.deepEqual(Object.keys(main.bin), ["keenable-mcp"]);
    assert.deepEqual(Object.keys(bin), ["keenable-mcp"]);
    for (const launcher of [join(work, "published.mjs"), join(alias, bin["keenable-mcp"])]) {
      assert.equal(await serverName(launcher), "keenable-web-search", launcher);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
