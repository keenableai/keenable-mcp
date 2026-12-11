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

export const DOCS_COMMIT = "c865e4e";
export const SOURCE_SHA256 = "ea770b78a94d6384bdbbc5dabaa6c706e0f7e8703fee3d16105d727206e396ad";
export const ROUTE = "mcp";
const START_PREFIX = "<!-- monitors-setup:start ";
export const START = `${START_PREFIX}keenable-external-docs@${DOCS_COMMIT} route=${ROUTE} -->`;
export const END = "<!-- monitors-setup:end -->";

const HERE = dirname(fileURLToPath(import.meta.url));
export const SOURCE = join(HERE, "monitors-setup.md");
export const SKILL = join(HERE, "..", "..", "skills", "keenable-mcp-monitors", "SKILL.md");
const ROUTE_LABEL = { cli: "CLI", mcp: "MCP" };
const ROUTE_COLUMNS = ["MCP", "CLI", "REST"];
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

// The docs file: frontmatter between two `---` lines, then the `# ` title, then the steps.
// Anything else is refused, so a changed layout fails loudly instead of rendering half a file.
function stepsOf(source) {
  if (!source.startsWith("---\n")) throw new Error("monitors-setup.md: no frontmatter at the top");
  const fmEnd = source.indexOf("\n---\n", 3);
  if (fmEnd < 0) throw new Error("monitors-setup.md: frontmatter is not closed");
  const body = source.slice(fmEnd + "\n---\n".length).replace(/^\n+/, "");
  const nl = body.indexOf("\n");
  const title = nl < 0 ? body : body.slice(0, nl);
  if (!/^# \S/.test(title)) throw new Error(`monitors-setup.md: expected a "# " title after the frontmatter, got: ${title}`);
  return body.slice(title.length).replace(/^\n+|\n+$/g, "");
}

export function render(source, route = ROUTE) {
  const body = stepsOf(source);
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

const count = (text, part) => text.split(part).length - 1;

// The generated block, found by the marker prefix, so a skill stamped with an older commit is
// found too. Exactly one start and one end, in that order, or it throws.
export function locate(text) {
  if (count(text, START_PREFIX) !== 1 || count(text, END) !== 1) {
    throw new Error("SKILL.md: needs exactly one monitors-setup start marker and one end marker");
  }
  const start = text.indexOf(START_PREFIX);
  const startEnd = text.indexOf("-->", start);
  const end = text.indexOf(END);
  if (startEnd < 0 || startEnd > end) throw new Error("SKILL.md: the start marker must come before the end marker");
  return { start, inner: startEnd + "-->".length, end };
}

export function between(text) {
  const { inner, end } = locate(text);
  return text.slice(inner, end).replace(/^\n+|\n+$/g, "");
}

// The skill with its generated block replaced by this text, stamped with the current commit.
export function splice(skill, text) {
  const { start, end } = locate(skill);
  return `${skill.slice(0, start)}${START}\n\n${text}\n\n${END}${skill.slice(end + END.length)}`;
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
    writeFileSync(SKILL, splice(readFileSync(SKILL, "utf8"), text));
  }
}
