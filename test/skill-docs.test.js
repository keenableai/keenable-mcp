import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { between, DOCS_COMMIT, END, FALLBACK, render, sha256, SKILL, SOURCE, SOURCE_SHA256, splice, START } from "../scripts/skill-docs/render.mjs";

const source = readFileSync(SOURCE, "utf8");
const skill = readFileSync(SKILL, "utf8");

test("the vendored monitors-setup.md is the docs file at the pinned commit", () => {
  assert.equal(sha256(source), SOURCE_SHA256);
  assert.ok(START.includes(`keenable-external-docs@${DOCS_COMMIT}`));
});

test("keenable-mcp-monitors holds the docs steps for the MCP route between its markers", () => {
  assert.ok(skill.includes(START) && skill.includes(END));
  assert.equal(between(skill), render(source));
  assert.ok(between(skill).endsWith(FALLBACK));
});

test("the MCP route keeps MCP rows, and REST only where a webhook secret needs it", () => {
  const text = render(source);
  assert.match(text, /\| MCP \| `create_monitor /);
  assert.doesNotMatch(text, /^\| CLI /m);
  assert.doesNotMatch(text, /^\| REST /m);
  assert.match(text, /^\| Monitor \| REST \| Secret \|$/m);
});

test("the skill keeps its own frontmatter and drops what the docs replaced", () => {
  assert.match(skill, /^---\nname: keenable-mcp-monitors\ndescription: .+\n---\n/);
  const own = skill.replace(between(skill), "");
  assert.ok(own.includes("## Tools missing or rejected"));
  for (const gone of ["cannot push messages into a chat", "every ten minutes", "`webhook.headers` instead"]) {
    assert.ok(!own.includes(gone), gone);
  }
});

test("--write replaces a block stamped with an older docs commit, keeping the text around it", () => {
  const old = "---\nname: x\n---\nabove\n<!-- monitors-setup:start keenable-external-docs@0000000 route=mcp -->\n\nold steps\n\n<!-- monitors-setup:end -->\nbelow\n";
  const out = splice(old, "new steps");
  assert.equal(out, `---\nname: x\n---\nabove\n${START}\n\nnew steps\n\n${END}\nbelow\n`);
  assert.equal(between(out), "new steps");
  assert.throws(() => splice(`${old}${START}\n${END}\n`, "x"), /exactly one/);
  assert.throws(() => splice("no markers here", "x"), /exactly one/);
});

test("render strips any title after the frontmatter and refuses a file without one", () => {
  const renamed = source.replace(/^# .*$/m, "# A renamed title");
  assert.equal(render(renamed), render(source));
  assert.throws(() => render(source.replace(/^# .*\n/m, "")), /title/);
  assert.throws(() => render(source.replace(/^---\n/, "")), /frontmatter/);
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

function feedbackCalls(markdown) {
  return markdown
    .split("\n")
    .filter((line) => line.startsWith("keenable_feedback {"))
    .map((line) => JSON.parse(line.slice("keenable_feedback ".length)));
}

test("keenable-mcp's feedback example rates results of the response it targets", () => {
  const mcp = readFileSync(new URL("../skills/keenable-mcp/SKILL.md", import.meta.url), "utf8");
  const calls = feedbackCalls(mcp);
  assert.ok(calls.some((c) => c.target.type === "session"));
  const rated = calls.filter((c) => c.target.type === "search" || c.target.type === "fetch");
  assert.ok(rated.length > 0);
  for (const call of rated) {
    const prefix = call.target.type === "search" ? "srh_" : "fch_";
    assert.ok(call.target.id.startsWith(prefix), call.target.id);
    assert.doesNotMatch(call.target.id, UUID);
    for (const result of call.results ?? []) {
      assert.ok(result.id.startsWith(`${call.target.id}.`), result.id);
      assert.match(result.id.slice(call.target.id.length + 1), /^[1-9][0-9]*$/);
      assert.ok(["positive", "negative"].includes(result.rating));
    }
  }
});
