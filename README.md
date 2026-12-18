# Keenable MCP

Hosted web search and page fetch for AI agents. No account or API key needed.

```text
https://api.keenable.ai/mcp
```

[![Install in Cursor](https://img.shields.io/badge/Cursor-Install_Keenable-000000?style=flat-square&logo=cursor)](https://cursor.com/en/install-mcp?name=keenable&config=eyJ1cmwiOiJodHRwczovL2FwaS5rZWVuYWJsZS5haS9tY3AifQ%3D%3D)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_Keenable-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=keenable&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A//api.keenable.ai/mcp%22%7D)
[![MCP Badge](https://lobehub.com/badge/mcp/keenableai-keenable-mcp)](https://lobehub.com/mcp/keenableai-keenable-mcp)
[![Emerging in Awesome AI Agents](https://img.shields.io/badge/Emerging_in-Awesome_AI_Agents-0969da)](https://github.com/NipunaRanasinghe/awesome-ai-agents/blob/main/EMERGING.md)

One Streamable HTTP endpoint gives any MCP client two tools: `search_web_pages`
finds current pages with URLs to cite, and `fetch_page_content` reads any page
as clean markdown. [Keenable](https://keenable.ai) runs the server, so most
clients just point at the URL; for clients that only start a stdio `command`
there is a thin npm wrapper, [`@keenable/mcp`](#stdio-wrapper). An optional
[API key](#api-key-optional) gives your organization its own rate limit.

**For agents:** every docs page is listed in
[docs.keenable.ai/llms.txt](https://docs.keenable.ai/llms.txt), setup steps for
the SDKs, MCP server and CLI are in
[docs.keenable.ai/skill.md](https://docs.keenable.ai/skill.md), and
[choose.md](https://docs.keenable.ai/choose.md) picks a product for a job.

**Keenable** is web search for AI agents: Search returns ranked web pages with
excerpts and URLs to cite, and Fetch returns any page as clean markdown. Both
work without an account or API key. Use the
[SDKs](https://github.com/keenableai/keenable-sdk) in application code, this
[MCP server](https://github.com/keenableai/keenable-mcp) to give an agent tools,
and the [CLI](https://github.com/keenableai/keenable-cli) from a terminal or to
set up MCP in your coding agents. Docs: [docs.keenable.ai](https://docs.keenable.ai).

## Ask your agent to install it

Paste this into Claude Code, Codex, Cursor or any agent that can edit its own
MCP config (the same prompt as on
[docs.keenable.ai/mcp-server](https://docs.keenable.ai/mcp-server#ask-your-agent-to-install-it)):

```text
Add the Keenable MCP server to this coding agent with no API key. Follow https://docs.keenable.ai/mcp-server.md and use the keyless URL it gives for this client: https://api.keenable.ai/mcp-public for Codex, Devin Desktop or a client that fails on OAuth discovery, otherwise https://api.keenable.ai/mcp. Then tell me how to restart or reload this client so it loads the server, and the test to run after that: search the web for "Keenable MCP server tools" with the `search_web_pages` tool and show the 3 cited results. If the call fails, stop and show me the error.
```

Most clients load MCP servers only when they start, so restart the client, or reload it where the client offers that, then ask for the test search in the new session. The test then runs on the server the agent added, not on one this session loaded earlier. In Claude Code, `/mcp`
then shows whether Keenable is connected.

## Setup

Clients with remote MCP support connect to the URL directly.

**Claude Code** is one command:

```sh
claude mcp add keenable --transport http https://api.keenable.ai/mcp --scope user
```

**Cursor** takes this entry in `~/.cursor/mcp.json`. Other clients use other keys or types
(Gemini CLI, VS Code, Cline, Windsurf): see [Setup by client](#setup-by-client) and the
[full client table](https://docs.keenable.ai/mcp-server).

```json
{
  "mcpServers": {
    "keenable": {
      "type": "streamable-http",
      "url": "https://api.keenable.ai/mcp"
    }
  }
}
```

**Codex** takes a table in `~/.codex/config.toml`. Codex has its own web search
turned on by default, and it keeps using that instead of Keenable, so turn it
off with the top-level `web_search` key. Put that key above the
`[mcp_servers.keenable]` line: a key written below a table header belongs to
that table, and Codex ignores it there without an error.

```toml
web_search = "disabled"

[mcp_servers.keenable]
url = "https://api.keenable.ai/mcp-public"
```

Without a key, use `/mcp-public`. On `/mcp`, the OAuth discovery metadata can
make Codex start a browser sign-in. To send a key, see [API key](#api-key-optional).
Restart Codex, then run `/mcp` to check that the server is connected.

### Setup by client

Other clients spell it differently:

| Client | Where | What differs |
|---|---|---|
| Claude Code | the command above, or `.mcp.json` | `"type": "http"` in `.mcp.json` (`--scope project` writes that file for you) |
| Claude Desktop, claude.ai and the Claude mobile apps | Connectors | Add **Keenable Web Search** from Claude's Connectors Directory, or add a custom connector with `https://api.keenable.ai/mcp-oauth`, which signs you in to Keenable. Claude Desktop's config file ignores `url` entries; use the [stdio wrapper](#stdio-wrapper) there. |
| Cline | `cline_mcp_settings.json` | Set `"type": "streamableHttp"`. Without a type Cline falls back to the legacy SSE transport. See [`llms-install.md`](llms-install.md). |
| VS Code | `.vscode/mcp.json` | The top-level key is `servers`, not `mcpServers`, and the type is `"http"`. |
| Codex | `~/.codex/config.toml` | See above. |
| Clients that fail on OAuth discovery | any | Use `https://api.keenable.ai/mcp-public`. It is the same server without OAuth metadata (and without the `mode` parameter). |

### Stdio wrapper

For clients or config paths that only accept a stdio `command` (for example
Claude Desktop's `claude_desktop_config.json`), run the wrapper with `npx`:

```json
{
  "mcpServers": {
    "keenable": {
      "command": "npx",
      "args": ["-y", "@keenable/mcp"]
    }
  }
}
```

That is all you need for keyless use.

## Try it

Once connected, ask your agent. Naming the tool makes sure the answer comes
from Keenable and not from a built-in search; check that the tool call it shows
comes from the `keenable` server:

- "Use search_web_pages to find what changed in the latest Node.js LTS release, and cite your sources."
- "Use search_web_pages with site vercel.com to find the Vercel Pro plan pricing page, and summarize the plan."
- "Use fetch_page_content to read https://docs.keenable.ai/mcp-server and tell me which URL Codex should use."
- "Use search_web_pages to find three recent articles on grid-scale battery storage, excluding pinterest.com and quora.com."

## Tools

| Tool | What it does | Access |
|---|---|---|
| `search_web_pages` | Live web search: ranked pages with title, URL, snippet and publish date | No key needed |
| `fetch_page_content` | Reads 1-20 web pages and returns clean markdown, or only what a `prompt` asks for | No key needed (1-10 URLs per call without a key) |
| `get_billing` | What each call costs and, with a key, your balance | No key needed |
| `keenable_feedback` | Tells Keenable how a search, fetch, session, monitor or delivery did: a `positive` or `negative` verdict, optional ratings of single results by the `[<id>]` shown with each (a search result: the page at that rank and its title and snippet; a batch fetch page: the content or `prompt` answer returned for that URL), and an optional comment (no secrets or personal data) | Opt-in: add `?tools=feedback` to the server URL (`?tools=monitors,feedback` with the Monitors tools); not listed under zero data retention |
| [Monitor tools](#monitor-tools) | Live Monitors: standing searches that deliver new pages about a topic | An API key or a Keenable sign-in, and Monitors on for your organization |

**When to use which:** search first to find sources, and the snippets often
answer the question. Fetch only the few pages worth reading in full, or a URL
the user names. Narrow a search with `site`, `exclude_domains` and
`published_after` (relative offsets such as `7d` work) rather than issuing a
wider one. For a broad question, run several focused searches instead of one
wide query.

<details>
<summary><b>All parameters</b></summary>

| Tool | Description |
|---|---|
| `search_web_pages` | Live web search. Args: `query` (required), plus optional `mode` (`pro` or `realtime`; not offered on `/mcp-public`), `site`, `exclude_domains`, `published_after` / `published_before`, `acquired_after` / `acquired_before`, `query_time` (point-in-time upper bound, not a recency filter), `max_results` (1-50), `snippet_max_length` (180-10000), `session_id`, `objective` (always fill it in: 2-3 natural sentences, no field labels or line breaks, on the facts a useful page would state (only ones you know), the task context the query leaves out, which sources count, and what is established or still unknown; at most 1,000 characters), `client_model` (the exact, versioned id of the model making the call; analytics only, it never changes the results), `output_format`, `disable_cards` (plain web pages instead of Keenable-written cards), `moderation` (`moderate` or `strict` to filter unsafe results; leave it out for none). |
| `fetch_page_content` | Read web pages and return clean markdown. Args: `urls` (1-20 URLs; 1-10 without an API key, where each URL counts as one request toward the keyless rate limit; with a key a call counts as one request however many URLs it has), optional `max_chars` (per page; when omitted, 20,000 characters in total, split evenly across the pages), `prompt` (applied to every page, returning only what you ask for; a page too long for a prompt fails with `prompt_input_too_long`, so fetch it again without `prompt`), `max_age_hours` (`-1` or 0-720: how old Keenable's indexed copy may be; `0` reads the page live; `-1` reads only the indexed copy, of any age, and a page with no indexed copy fails), `session_id`, `client_model` (as for search; analytics only), `output_format`. `url` and `live` are deprecated but still accepted (`live: true` means `max_age_hours: 0`). One URL returns the page as before; several pages are separated by `---` in text and come back as `{"results": [...]}` with `output_format: "json"`, where a page that failed carries its error. The call is a tool error only when every page fails, or when a URL is invalid, private or listed twice (then nothing is fetched). Errors say whether a retry can help (`Retryable: yes` or `no`). |
| `get_billing` | What each Keenable call costs and, with an API key, your organization's balance and where to top up. No arguments. Free. |
| `keenable_feedback` | Listed only when the server URL's `tools` parameter names `feedback` (or `keenable_feedback`), with or without a key, and never under zero data retention. Args: `target` (required: `type` is `search`, `fetch`, `session`, `monitor` or `delivery`; `id` is the response `id` (`srh_…` / `fch_…`) for a search or fetch, the `session_id` for a session, `mon_…` or `dlv_…`), `rating` (required: `positive` or `negative`, for the target as a whole), optional `results` (search, fetch and delivery only: `[{"id": "<the [<id>] shown with the result>", "rating": "positive"\|"negative"}]`, each id at most once), optional `comment` (at most 2,000 characters; no secrets or personal data). Free. |

</details>

### `objective`

Don't put personal or confidential details in objective; it is sent to Keenable with the query.

### `exclude_domains`

Use `site` for one site and `exclude_domains` (array) to drop sites from the
results. This section is the one place the rules are written down; the skill
and `llms-install.md` point here.

- Hosts, such as `example.com`. Each host covers its subdomains
  (`yahoo.com` covers `finance.yahoo.com`). Hosting suffixes such as
  `github.io` or `blogspot.com` are accepted as hosts.
- A public suffix written with a leading dot, such as `.gov` or `.co.uk`,
  excludes every host under it (`*.gov` means the same). The suffix must be on
  the Public Suffix List, and it covers only hosts under it: `.gov` doesn't
  exclude `gov.uk`.
- Up to 1,000 distinct hosts, 2,000 entries as sent, 2,048 bytes per entry.
- The server cleans up surrounding spaces, case, an `http://` or `https://`
  scheme, a leading `www.`, a port, a trailing `/` or `.`, and a query string
  or fragment.
- It rejects anything else with a 400 `invalid_filter` error whose `field`,
  `value` and `reason` name the entry (or the count, for a limit): an empty
  entry, a path, another scheme, a bare suffix such as `com` or `co.uk`, a
  dotted name that isn't a public suffix such as `.example`, a wildcard on a
  host such as `*.un.org`, an IP address, a `user@` prefix, or an invalid
  host.
- If every result is excluded, the response can be empty.

The hosted server is the validator; the npm wrapper passes the list through
unchanged. `src/tools.js` copies the server's own parameter text verbatim, so
it changes only when the server's does.

## API key (optional)

Keenable is keyless by default (1,000 requests per hour per IP address). To
lift the hourly rate limit, pass a key.

**Rate limits:** 10 calls per second per organization with a key (by default;
raise it from the console), and 10 per second plus 1,000 per hour per IP
address without one. Searches and fetches share the limit. The server's
instructions tell agents to send at most 5 calls at once and to wait out the
`Retry after` a rate-limit error states.

Claude Code:

```sh
claude mcp add keenable --transport http https://api.keenable.ai/mcp --scope user \
  --header "X-API-Key: YOUR_KEY"
```

Codex (`~/.codex/config.toml`, with the `/mcp` URL):

```toml
web_search = "disabled"

[mcp_servers.keenable]
url = "https://api.keenable.ai/mcp"
http_headers = { "X-API-Key" = "YOUR_KEY" }
```

To keep the key out of the file, replace `http_headers` with
`env_http_headers = { "X-API-Key" = "KEENABLE_API_KEY" }`. Codex then reads the
header value from the `KEENABLE_API_KEY` environment variable.

Remote (JSON):

```json
{
  "mcpServers": {
    "keenable": {
      "type": "streamable-http",
      "url": "https://api.keenable.ai/mcp",
      "headers": { "X-API-Key": "YOUR_KEY" }
    }
  }
}
```

Stdio:

```json
{
  "mcpServers": {
    "keenable": {
      "command": "npx",
      "args": ["-y", "@keenable/mcp"],
      "env": { "KEENABLE_API_KEY": "YOUR_KEY" }
    }
  }
}
```

## Agent stores

Each store has its own listing, and each one tags its traffic with its own
`keenable_title` so calls can be counted per store:

| Store | Listing source | Install |
|---|---|---|
| Claude Code plugins | [`listings/claude-code`](listings/claude-code) via [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json) | `/plugin marketplace add keenableai/keenable-mcp`, then `/plugin install keenable@keenable` |
| Cursor | [`listings/cursor`](listings/cursor) via [`.cursor-plugin/marketplace.json`](.cursor-plugin/marketplace.json) | From the Cursor marketplace or cursor.directory once listed |
| Cline MCP Marketplace | [`llms-install.md`](llms-install.md) | From Cline's MCP Marketplace once listed |
| skills.sh | [`skills/keenable-web-search`](skills/keenable-web-search) | `npx skills add keenableai/keenable-mcp --skill keenable-web-search` |
| skills.sh (MCP skills) | [`skills/keenable-mcp*`](skills) | All six, as below |
| Official MCP Registry | [`server.json`](server.json) | [`ai.keenable/web-search`](https://registry.modelcontextprotocol.io/v0/servers?search=ai.keenable) |

The `keenable-mcp*` skills teach an agent to use this server's tools: when to
search or fetch, how to write `objective`, multi-source research with a cited
report, docs lookup before writing code, and Live Monitors. They mirror the
[CLI skills](https://github.com/keenableai/keenable-cli/tree/main/skills) one
for one, with MCP tool calls in place of `keenable` commands. The router
(`keenable-mcp`) points to the other five, so install them together:

```sh
npx skills add keenableai/keenable-mcp --skill keenable-mcp --skill keenable-mcp-search \
  --skill keenable-mcp-fetch --skill keenable-mcp-research \
  --skill keenable-mcp-docs-lookup --skill keenable-mcp-monitors
```

To install one skill, pass only its name. The `keenable-web-search` skill is
separate: it runs a bundled script and needs no MCP server.

[`listings/SUBMISSION.md`](listings/SUBMISSION.md) tracks where each listing is
submitted and its status.

## Monitor tools

The hosted server also has eight
[Live Monitors](https://docs.keenable.ai/products/monitors) tools. The server
lists them next to the three base tools whenever the connection carries an API
key (or a Keenable sign-in on a remote connection) and Monitors is on for your
organization. Keyless connections list no Monitors tools. Claude Code with a
key:

```sh
claude mcp add keenable --transport http "https://api.keenable.ai/mcp" --scope user \
  --header "X-API-Key: YOUR_KEY"
```

To list fewer of them, name the ones you want in the `tools` query parameter,
such as `tools=get_deliveries,list_monitors` (or the same names repeated:
`tools=get_deliveries&tools=list_monitors`). The base tools stay listed, names
that are not Monitors tools are ignored (except `feedback`, which adds
`keenable_feedback`), and a Monitors tool left out of the list answers
`unknown_tool`, including in a list that names only `feedback`. `tools=monitors` names all eight. A read-only
reader for a scheduled task:

```text
https://api.keenable.ai/mcp?tools=list_monitors,get_deliveries
```

| Tool | What it does |
|---|---|
| `create_monitor` | Starts watching the web for news about a topic (`search.query`). The first delivery comes at once, also when it has no results. |
| `list_monitors` | Lists your organization's monitors, newest first. `status` is `active`, `paused` or `deleted`; deleted ones are listed only when asked for. |
| `get_monitor` | Reads one monitor by `id`. |
| `update_monitor` | Changes a monitor. A field you don't send keeps its value; `status` pauses (`paused`) or resumes (`active`) it. |
| `trigger_monitor` | Runs a monitor now. The run always makes a delivery, an empty one too. |
| `delete_monitor` | Deletes a monitor. It answers with `status: deleted`, `deleted_at` and `restorable_until`: it can be restored for 30 days. |
| `restore_monitor` | Brings back a monitor deleted in the last 30 days, with its id, settings and deliveries. |
| `get_deliveries` | Reads deliveries, oldest first, across all monitors or for one (`monitor_id`). |

Arguments are snake_case, as on the
[Monitors API](https://docs.keenable.ai/products/monitors): `search` (`query`,
`objective`, `exclude_domains`, `moderation`), `schedule`, `webhook`,
`max_results`, `snippet_max_length`, `min_importance` (`regular`, `notable` or
`major`), `deduplicate` and `metadata`.

- **Setup.** An agent sets a monitor up end to end with
  https://docs.keenable.ai/skill.md (steps:
  https://docs.keenable.ai/monitors-setup.md).
- **Schedule.** Without `schedule`, a monitor created over MCP is live.
  `"schedule": "live"` sends each result as soon as it is found, and an object
  with `interval` (such as `{"interval": "1d"}`) or `cron` (with an optional
  `timezone`) sends a delivery at each time. `null` is refused.
- **Size of a delivery.** `create_monitor` defaults to `max_results` 10 and
  `snippet_max_length` 1000. Over MCP, `max_results` × `snippet_max_length`
  must be at most 30,000 (for example 10 × 3,000 or 100 × 300), so
  `max_results: null` (no limit) is refused there.
- **Webhook.** Pass `webhook` (`url`, optional `events` and `headers`) to have
  deliveries pushed to your server. MCP answers never carry `webhook.secret`:
  to check signatures, create the monitor with the
  [Monitors API](https://docs.keenable.ai/products/monitors), whose answer
  returns the secret once.
- **Reading.** MCP Events (push into the session) need the remote HTTP server
  and a host that supports them: the stdio bridge in this package passes tools
  only. Otherwise news is pulled: `get_deliveries` without `after` returns the deliveries this reader
  has not been given yet, and the server remembers what was read, so a
  scheduled task that starts a new chat every hour still gets each delivery
  once. `peek: true` looks without moving the reader's place, `after` (a
  delivery id such as `dlv_123`) reads on from a given delivery, `reader` gives
  a second person or task a place of its own, and a delivery with
  `next_cursor` has more results: call again with its `monitor_id` and
  `cursor`.

An organization can have 20 active monitors by default. Live Monitors cost $2
per 1,000 deliveries that have results (a delivery carries up to 10 results
at that price), plus $1 per 1,000 results past the tenth in a delivery; an
empty delivery is free. See [Pricing](https://docs.keenable.ai/pricing).

The wrapper forwards these tools like the others: set `KEENABLE_API_KEY` to
get them through `npx @keenable/mcp`. To narrow them, add `tools` to the
wrapper's URL. Quote it, since `&` ends a shell command:

```sh
export KEENABLE_MCP_URL='https://api.keenable.ai/mcp?keenable_title=npm&tools=list_monitors,get_deliveries'
```

Its built-in copy of the tools (used when the hosted server can't be reached)
holds only the three keyless tools: `search_web_pages`, `fetch_page_content`
and `get_billing`.

## How the wrapper works

`@keenable/mcp` is a small stdio bridge: it connects to the hosted server over
Streamable HTTP and forwards every tool the server exposes. There is no
search logic in this package; the index and tools live behind
`https://api.keenable.ai/mcp`. Environment variables:

- `KEENABLE_API_KEY` — optional API key, sent as `X-API-Key`.
- `KEENABLE_MCP_URL` — override the endpoint (defaults to `https://api.keenable.ai/mcp?keenable_title=npm`). It must be an `https://` URL; plain `http://` is accepted only for `localhost`, `127.0.0.1` and `[::1]`. A URL with a user or password is refused: the key belongs in `KEENABLE_API_KEY`.
- `KEENABLE_NO_CLIENT_ID` — set to any non-empty value to turn off the anonymous client ID (below).

The wrapper sends the API key to that address only. If the server answers with
a redirect, the wrapper does not follow it and the call fails with a message
saying so (the target is not shown); set `KEENABLE_MCP_URL` to the final address.

If the hosted server can't be reached when the wrapper starts (no network, a
rejected API key), it still starts: it lists its built-in copy of the tools,
and a tool call returns the reason as a tool error, so the model can report
it. Every call tries the connection again, so nothing needs restarting once
the problem is fixed. The reason is also written to stderr, which most clients
keep in their MCP server log.

The wrapper waits up to 10 seconds for the hosted server before starting
without it. A session started that way does not get the hosted server's usage
instructions; they are back the next time the client launches the wrapper. An
invalid `KEENABLE_MCP_URL` is the one thing that stops it: it prints one line
saying what to change and exits.

Behind an HTTP proxy, Node does not read `HTTPS_PROXY` by default. On Node
22.21 or newer, add `"NODE_USE_ENV_PROXY": "1"` to the `env` block next to your
proxy variables.

### Anonymous client ID

Without an API key, the hosted server issues the wrapper an anonymous client
ID, so keyless traffic can be told apart by an identifier the server issued
rather than by address or user agent. The server sends it in the
`X-Keenable-Client` response header; the wrapper sends it back in the same
header on later requests and replaces it whenever the server sends a new one.

- **What it is:** an opaque token of up to 128 characters. It identifies an
  installation, not a person, and carries no personal data. It is not a
  credential and grants nothing.
- **Where it lives:** `keenable/client-id` in your config directory:
  `$XDG_CONFIG_HOME` if set to an absolute path, otherwise `%APPDATA%` on
  Windows and `~/.config` elsewhere. The Keenable SDKs use the same file, so
  one machine keeps one ID. If the file can't be written, the ID lasts only
  until the wrapper exits. When `KEENABLE_MCP_URL` points at another server
  than `https://api.keenable.ai`, the file is neither read nor written: that
  server's ID lasts only until the wrapper exits.
- **Several wrappers at once:** if two start together on a machine with no
  ID yet, the first to save keeps its ID and the other switches to it.
- **With an API key:** not used. The wrapper neither sends, reads nor stores it.
- **Turn it off:** set `KEENABLE_NO_CLIENT_ID=1` in the wrapper's `env` block.
  The wrapper then never reads, writes or sends an ID. To get a new ID, stop
  every running wrapper, delete the file and start them again: a running
  wrapper keeps the ID it loaded.

## Development

```sh
npm install
npm test
```

`npm test` runs the unit tests and a stdio smoke test of the discovery build
(`src/discovery.js`): `initialize` must advertise the server metadata and
`tools/list` must return the three tools a keyless connection lists. It also runs the bridge (`src/index.js`)
against a local stand-in for the hosted server, so no test needs the network. CI runs it on Node 18, 20 and 22 and on
the oldest MCP SDK the package accepts. The skill script's tests run with
`python3 -I -m unittest discover -s test/skill -p "test_*.py"`, also in CI. They
live outside `skills/` so `npx skills add` does not install them.

## Releasing

The npm version lives only in `package.json`; the bridge reads it at runtime.
`server.json` (the MCP Registry manifest) must repeat it as a literal in
`packages[].version`, so bump both. `npm run check:version` compares them and
runs automatically before `npm publish`. The top-level `server.json` `version`
is the registry entry's own version and is bumped whenever `server.json`
changes. The live registry entry is 0.2.1; the version in `server.json` is
published with the next npm release.

To release a new npm version:

1. Bump `version` in `package.json` and `packages[].version` in `server.json`,
   and merge to `main`.
2. Create a GitHub Release tagged `v` plus the `version` in `package.json` on
   that commit.
3. `publish-npm.yml` checks that the tag matches `package.json`, runs the
   tests, and publishes to npm with Trusted Publishing (OIDC, no token). It
   ignores releases whose tag does not start with `v`.

The MCP Registry entry is still published by hand: bumping
`packages[].version` changes `server.json`, so also bump its top-level
`version` and run `mcp-publisher publish`.

## Links

- Docs: https://docs.keenable.ai/mcp-server
- Site: https://keenable.ai
- Registry: [`ai.keenable/web-search`](https://registry.modelcontextprotocol.io/v0/servers?search=ai.keenable) (Official MCP Registry)
- Glama: [`ai.keenable/web-search`](https://glama.ai/mcp/connectors/ai.keenable/web-search)

## License

MIT
