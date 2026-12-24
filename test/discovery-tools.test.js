import { test } from "node:test";
import assert from "node:assert/strict";
import { TOOLS } from "../src/tools.js";

const search = TOOLS.find((t) => t.name === "search_web_pages");

test("search_web_pages keeps site as a string", () => {
  assert.equal(search.inputSchema.properties.site.type, "string");
});

test("search_web_pages declares exclude_domains as an array of strings", () => {
  const prop = search.inputSchema.properties.exclude_domains;
  assert.ok(prop, "exclude_domains missing");
  assert.equal(prop.type, "array");
  assert.deepEqual(prop.items, { type: "string" });
  assert.equal("default" in prop, false);
});

test("exclude_domains stays optional; only query is required", () => {
  assert.deepEqual(search.inputSchema.required, ["query"]);
});

const fetchTool = TOOLS.find((t) => t.name === "fetch_page_content");

test("fetch_page_content takes urls as an array of 1 to 20 strings", () => {
  const prop = fetchTool.inputSchema.properties.urls;
  assert.equal(prop.type, "array");
  assert.deepEqual(prop.items, { type: "string" });
  assert.equal(prop.minItems, 1);
  assert.equal(prop.maxItems, 20);
});

test("fetch_page_content takes max_age_hours -1 to 720", () => {
  const prop = fetchTool.inputSchema.properties.max_age_hours;
  assert.equal(prop.type, "number");
  assert.equal(prop.minimum, -1);
  assert.equal(prop.maximum, 720);
});

test("fetch_page_content requires urls and takes no other spelling of it", () => {
  const { properties, required, additionalProperties } = fetchTool.inputSchema;
  assert.equal("url" in properties, false);
  assert.equal("live" in properties, false);
  assert.deepEqual(required, ["urls"]);
  assert.equal(additionalProperties, false);
});

test("no tool schema carries the deprecated keyword, which Gemini rejects", () => {
  const keys = [];
  JSON.stringify(
    TOOLS.map((tool) => tool.inputSchema),
    (key, value) => {
      keys.push(key);
      return value;
    },
  );
  assert.equal(keys.includes("deprecated"), false);
});

test("client_model is a plain string, since Gemini rejects type arrays", () => {
  for (const name of ["search_web_pages", "fetch_page_content"]) {
    const tool = TOOLS.find((t) => t.name === name);
    assert.equal(tool.inputSchema.properties.client_model.type, "string");
  }
});
