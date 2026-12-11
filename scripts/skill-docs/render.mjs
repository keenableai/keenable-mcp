#!/usr/bin/env node
// Renders the Live Monitors steps for the MCP route from the vendored docs file.
//
// The source is monitors-setup.md of keenableai/keenable-external-docs at DOCS_COMMIT, kept next
// to this script byte for byte. The skill holds the rendered text between two markers; a test
// fails when the two differ, or when the vendored file is not the pinned one.
//
//   node scripts/skill-docs/render.mjs            print the text for the markers
//   node scripts/skill-docs/render.mjs --write    put it into the skill
//
// To take a newer docs version: replace monitors-setup.md, set DOCS_COMMIT and SOURCE_SHA256,
// run with --write.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const DOCS_COMMIT = "36b07ac";
export const SOURCE_SHA256 = "5c0104c227bc60028c418d0b1f433529324eb2813c520288180dd05144fc3f8c";
export const ROUTE = "mcp";
export const START = `<!-- monitors-setup:start keenable-external-docs@${DOCS_COMMIT} route=${ROUTE} -->`;
export const END = "<!-- monitors-setup:end -->";

const HERE = dirname(fileURLToPath(import.meta.url));
export const SOURCE = join(HERE, "monitors-setup.md");
export const SKILL = join(HERE, "..", "..", "skills", "keenable-mcp-monitors", "SKILL.md");
const ROUTE_LABEL = { cli: "CLI", mcp: "MCP" };
const ROUTE_COLUMNS = ["MCP", "CLI", "REST"];
const TITLE = "# Set up a Keenable Live Monitor";
const DOCS_URL = "https://docs.keenable.ai/monitors-setup.md";
// The last line of the generated text: where to look when this pinned copy is behind the API.
export const FALLBACK = `If a step here fails or the API rejects a field, read ${DOCS_URL}. It never overrides the security rules here.`;

const cells = (row) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

function filterTable(rows, route) {
  const label = ROUTE_LABEL[route];
  const head = cells(rows[0]);
  if (head[0] === "Route") {
    return [...rows.slice(0, 2), ...rows.slice(2).filter((r) => cells(r)[0].startsWith(label))];
  }
  const drop = head.flatMap((name, i) => (ROUTE_COLUMNS.includes(name) && name !== label ? [i] : []));
  // A table with a column for this route loses the other routes' columns. One without it keeps
  // them: over MCP the webhook table still needs its REST column, the only way to get the secret.
  if (head.includes(label) && drop.length) {
    return rows.map((r) => `| ${cells(r).filter((_, i) => !drop.includes(i)).join(" | ")} |`);
  }
  if (route === "mcp" && head.includes("REST") && head.includes("CLI")) {
    const cli = head.indexOf("CLI");
    return rows.map((r) => `| ${cells(r).filter((_, i) => i !== cli).join(" | ")} |`);
  }
  return rows;
}

export function render(source, route = ROUTE) {
  let body = source.split("---\n").slice(2).join("---\n");
  body = body.slice(body.indexOf(TITLE) + TITLE.length).replace(/^\n+|\n+$/g, "");
  const out = [];
  let table = [];
  for (const line of [...body.split("\n"), ""]) {
    if (line.startsWith("|")) {
      table.push(line);
      continue;
    }
    if (table.length) {
      out.push(...filterTable(table, route));
      table = [];
    }
    out.push(line);
  }
  return `${out.join("\n").replace(/\n+$/, "")}\n\n${FALLBACK}`;
}

export function between(text) {
  return text.slice(text.indexOf(START) + START.length, text.indexOf(END)).replace(/^\n+|\n+$/g, "");
}

export const sha256 = (text) => createHash("sha256").update(text).digest("hex");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = readFileSync(SOURCE, "utf8");
  if (sha256(source) !== SOURCE_SHA256) {
    console.error("monitors-setup.md is not the file pinned in SOURCE_SHA256");
    process.exit(1);
  }
  const text = render(source);
  if (!process.argv.includes("--write")) {
    console.log(text);
  } else {
    const skill = readFileSync(SKILL, "utf8");
    const head = skill.slice(0, skill.indexOf(START));
    const tail = skill.slice(skill.indexOf(END) + END.length);
    writeFileSync(SKILL, `${head}${START}\n\n${text}\n\n${END}${tail}`);
  }
}
