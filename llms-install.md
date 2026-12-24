# Installation guide for Cline

This server is keyless by default. No signup, account, or API key is required to
install or use it.

## Install

The server is hosted, so Cline connects to its URL directly. Add this to
`cline_mcp_settings.json`:

```json
{
  "mcpServers": {
    "keenable": {
      "type": "streamableHttp",
      "url": "https://api.keenable.ai/mcp-public?keenable_title=cline"
    }
  }
}
```

That is the complete setup: nothing to install and no Node.js needed. Keep
`"type": "streamableHttp"`; without it Cline falls back to the legacy SSE
transport and cannot connect. `keenable_title=cline` only tags the install as
coming from Cline; if you are installing for any client other than Cline, drop
it so the install is not counted as Cline.

The server exposes three tools without an API key:

- `search_web_pages` — live web search. Required arg `query`; optional `site`, `exclude_domains` (array of hosts, each covering its subdomains, or public suffixes with a leading dot such as `.gov`; up to 1,000 distinct entries; the API rejects anything else with `invalid_filter`; full rules in the README's `exclude_domains` section), `published_after`/`published_before`, `acquired_after`/`acquired_before`, `query_time` (point-in-time upper bound, not a recency filter), `max_results` (1-50), `snippet_max_length` (180-10000), `session_id`, `objective` (always fill it in: 2-3 natural sentences, no field labels or line breaks, on the facts a useful page would state (only ones you know), the task context the query leaves out, which sources count, and what is established or still unknown; at most 1,000 characters), `output_format`, `disable_cards` (plain web pages instead of Keenable-written cards), `moderation` (`moderate` or `strict` to filter unsafe results; leave it out for none). With an API key (below), it also takes `mode` (`pro` or `realtime`).
- `fetch_page_content` — read web pages and return clean markdown. Arg `urls` (1-20 URLs; 1-10 without an API key, each counting as one request toward the keyless rate limit); optional `max_chars` (per page; when omitted, 20,000 characters in total, split evenly across the pages), `prompt` (applied to every page, returning only what you ask for), `max_age_hours` (`-1` or 0-720; `0` reads the page live; `-1` reads only the indexed copy, of any age, and fails a page with none), `session_id`, `output_format`. The server no longer takes `url` or `live`: send `urls`, and `max_age_hours: 0` for a live read. Several pages come back separated by `---` (or as `{"results": [...]}` in JSON).
- `get_billing` — what each call costs and, with an API key, your organization's balance. No arguments. Free.

Don't put personal or confidential details in objective; it is sent to Keenable with the query.

With an API key, the server also lists the eight Live Monitors tools:
`create_monitor`, `list_monitors`, `get_monitor`, `update_monitor`,
`trigger_monitor`, `delete_monitor`, `restore_monitor` and `get_deliveries`, if
Live Monitors is turned on for the key's organization (otherwise only the three
tools above are listed). A `tools` parameter in the URL, such as
`tools=list_monitors,get_deliveries`, lists only the Monitors tools it names.
They take snake_case arguments. Without
`schedule` a monitor created over MCP is live: each result is sent as soon as
it is found. To set a monitor up end to end, follow
https://docs.keenable.ai/skill.md. MCP Events need the remote HTTP server: the
stdio bridge passes tools only. An organization can have 20 active monitors by
default, and a delivery with results is paid (see the README's Monitor tools
section).

## Optional: API key

Keenable is keyless (1,000 requests/hour). To lift the cap, send an API key in
the `X-API-Key` header and use the `/mcp` URL:

```json
{
  "mcpServers": {
    "keenable": {
      "type": "streamableHttp",
      "url": "https://api.keenable.ai/mcp?keenable_title=cline",
      "headers": { "X-API-Key": "YOUR_KEY" }
    }
  }
}
```

## Verify

After install, ask the agent to list tools for the `keenable` server; it should
return `search_web_pages`, `fetch_page_content` and `get_billing` (plus the
Monitors tools with a key, for an organization that has Live Monitors turned
on). A simple check is to run a
`search_web_pages` call with `query: "model context protocol"`.

## Get a key

To lift the keyless cap, [sign up](https://app.keenable.ai/signup?utm_source=cline&utm_medium=registry) and create a key in the console.

## Requirements

- A Cline version with Streamable HTTP support (`"type": "streamableHttp"`).
- Outbound HTTPS access to `https://api.keenable.ai`.
