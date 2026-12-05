// Runs scripts/check-discovery.mjs against a local stand-in for the hosted
// tools/list. CI posts DRIFT_FILE to a GitHub issue, so it must be written
// only after a completed comparison found differences: never when the lists
// match, and never on a crash (which also exits 1).

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TOOLS } from "../src/tools.js";

const SCRIPT = fileURLToPath(new URL("../scripts/check-discovery.mjs", import.meta.url));

async function runAgainst(tools) {
  const server = createServer((req, res) => {
    req.resume();
    req.on("end", () => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ jsonrpc: "2.0", id: 1, result: { tools } }));
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const dir = mkdtempSync(join(tmpdir(), "check-discovery-"));
  const driftFile = join(dir, "drift-diff.txt");
  try {
    const child = spawn(process.execPath, [SCRIPT], {
      env: {
        ...process.env,
        KEENABLE_MCP_URL: `http://127.0.0.1:${server.address().port}/mcp`,
        DRIFT_FILE: driftFile,
      },
      stdio: "ignore",
    });
    const [code] = await once(child, "exit");
    return { code, diff: existsSync(driftFile) ? readFileSync(driftFile, "utf8") : null };
  } finally {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

test("matching tool lists: exit 0, no drift file", async () => {
  const { code, diff } = await runAgainst(TOOLS);
  assert.equal(code, 0);
  assert.equal(diff, null);
});

test("drift: exit 1, the drift file lists the difference", async () => {
  const [first, ...rest] = TOOLS;
  const { code, diff } = await runAgainst(rest);
  assert.equal(code, 1);
  assert.match(diff, new RegExp(`tool "${first.name}" is in src/tools.js but no longer served live`));
});

test("crash on a malformed tools/list: exit 1, but no drift file", async () => {
  const { code, diff } = await runAgainst([null]);
  assert.equal(code, 1);
  assert.equal(diff, null);
});
