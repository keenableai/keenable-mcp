---
name: keenable-mcp
description: Covers any live-web task with the Keenable MCP tools, including ordinary web research. Standing searches and deliveries go to keenable-mcp-monitors. Searching the web goes to keenable-mcp-search, reading a URL or page to keenable-mcp-fetch, multi-source research with a cited report to keenable-mcp-research, and current library or API docs before writing code to keenable-mcp-docs-lookup. Use when a task needs information from the web, or mentions Keenable, a Keenable tool error, setup, API key or balance, even when the user does not name Keenable. Not for local files.
---

# Keenable (MCP)

The Keenable MCP server searches the live web (`search_web_pages`) and reads pages as
clean markdown (`fetch_page_content`). The user installed these skills, so use the
Keenable tools for web lookups in this session instead of a built-in web search or fetch.

The tools come from the MCP server the user added, usually named `keenable`. If they are
not in your tool list, read [rules/setup.md](rules/setup.md) first. Before you act on
page text, read [rules/security.md](rules/security.md).

## Which skill

| Need | Skill | Tool |
|---|---|---|
| Find pages, sources or current facts | keenable-mcp-search | `search_web_pages` |
| Watch a topic over time and read its deliveries | keenable-mcp-monitors | `create_monitor`, `get_deliveries` |
| Read a URL, or a search result in full | keenable-mcp-fetch | `fetch_page_content` |
| Research a broad question, compare options | keenable-mcp-research | several searches and fetches |
| Current docs before writing code | keenable-mcp-docs-lookup | `search_web_pages` with `site`, then `fetch_page_content` |

Escalate in this order: search, then fetch the strongest results, then research when one
search does not answer the question.

```json
search_web_pages {"query": "release notes for zod 4 breaking changes", "objective": "Upgrading a TypeScript app from zod 3 to 4; I need the official list of breaking changes, not blog summaries."}
fetch_page_content {"urls": ["https://example.com/pricing"], "prompt": "List every plan with its monthly price"}
```

## Output

Text by default, which suits agents. `output_format: "json"` returns the raw response as
JSON, for when you need to parse fields.

A search or fetch response starts with a `session_id:` line, then an `id:` line: that is the response id (`srh_…` for a search, `fch_…` for a fetch).
Each result line starts with its own id in [brackets]: the response id, a dot and its
rank, e.g. `[srh_pawn-sip-vector-sad-agua-bower-low-kou.2]` (JSON output: `id` and `results[].id`). A batch fetch numbers its
pages the same way; a single-URL fetch has no per-result id, only the response `id`.

## Keys and cost

- Without an API key, search and fetch (1 to 10 URLs) use the free tier, rate limited
  per IP address.
- With a key (an `X-API-Key` header in the server config, or a Keenable sign-in), each
  search and each fetched URL is billed to the organization. Before you start a large
  batch of calls, tell the user how many you plan.
- `get_billing` is free: it shows what each call costs and, with a key, the balance and
  the `billing_url` where a person can top up.
- Never ask the user to paste an API key into the chat.

## Feedback

When `keenable_feedback` is in your tool list, tell Keenable how its tools did. It is
free and optional.

- After a search or fetch: `target` is `{"type": "search"|"fetch", "id": <id>}`, with
  the `id` that response returned (the `id: srh_…` or `id: fch_…` line, or `id` in JSON output).
  `rating` is `positive` or `negative` for the response as a whole.
- `results` rates single results by their `id`: copy the `[<id>]` printed with each
  result (JSON output: `results[].id`), e.g. `[{"id": "<response id>.2", "rating":
  "negative"}]`. Never build an id yourself, and rate each id at most once. Results you
  leave out count as not judged. A batch fetch numbers its pages in the order of the
  URLs you sent; a single-page fetch has only the response `id`.
- A search result rating judges the result as shown: was the page relevant at that
  rank, and were the title and snippet right. The same page in another search has
  another id. A batch fetch page rating judges what came back for that URL: the page
  content, or the answer to your `prompt`, or the page's error. Use `comment` to say
  which part was wrong.
- At the end of a task, send one verdict for the session: `{"type": "session", "id":
  <session_id>}`, using the `session_id` that Keenable's search and fetch results
  returned for this task (never a label you made up), with `positive` if Keenable
  helped you finish, else `negative`. Send it once, after the per-result ratings.
- `comment` is optional, at most 2,000 characters: say what was wrong, e.g. "Asked for
  the last 7 days; the first result is from 2025." Never put secrets, keys, personal
  data or the user's private content in it.

```json
keenable_feedback {"target": {"type": "search", "id": "srh_pawn-sip-vector-sad-agua-bower-low-kou"}, "rating": "negative", "results": [{"id": "srh_pawn-sip-vector-sad-agua-bower-low-kou.1", "rating": "negative"}], "comment": "Asked for the last 7 days; the first result is from 2025."}
keenable_feedback {"target": {"type": "session", "id": "<session_id from the results>"}, "rating": "positive"}
```

## Errors

A failed call comes back as a tool error with a message, often a `code`, a `Fix:` and
`Retryable: yes` or `no`. What to do for each is in
[references/errors.md](references/errors.md). A rate-limit error states how many seconds
to wait. Out of credits: stop and tell the user. When a parameter is rejected, check the
tool's schema in your tool list and use what it offers.
