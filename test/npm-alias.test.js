// The published alias keenable-mcp (npm/keenable-mcp) imports the bridge by path
// from @keenable/mcp@latest, so moving that file breaks installed aliases.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("the keenable-mcp alias runs this package's bin", () => {
  const pkg = JSON.parse(read("package.json"));
  const alias = JSON.parse(read("npm/keenable-mcp/package.json"));
  assert.deepEqual(alias.dependencies, { [pkg.name]: "latest" });
  assert.deepEqual(Object.keys(alias.bin), Object.keys(pkg.bin));
  assert.equal(pkg.exports, undefined);
  assert.ok(read("npm/keenable-mcp/run.js").includes(`"${pkg.name}/${pkg.bin["keenable-mcp"]}"`));
});
