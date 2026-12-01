# Keenable Web Search for Claude Code

Gives Claude Code live web search and page reading through Keenable, a web
search engine built for AI agents. The plugin adds one remote MCP server with
four tools (five with an API key and Monitors access):

- `search_web_pages` finds current pages on any topic, narrowed by site and
  publish date.
- `fetch_page_content` reads any URL as clean markdown, or returns only the
  part you ask for.
- `find_tools` finds what the list leaves out: billing, and more search and
  fetch options.
- `read_tool` runs a read tool that `find_tools` found, such as billing.
- `write_tool` runs a write tool that `find_tools` found, such as creating a
  monitor. It is listed only with an API key and Monitors access.

It is keyless: there is no sign-in and nothing to configure. Keyless calls run
on the shared public tier (1,000 requests per hour per IP). To run on your own
Keenable account with its own limits, add the server with your API key instead,
as described in the [Claude Code guide](https://docs.keenable.ai/integrations/claude?utm_source=claude-plugin&utm_medium=registry).

## Install

```text
/plugin marketplace add keenableai/keenable-mcp
/plugin install keenable@keenable
```

Run `/mcp` to check that the server is connected with its four tools. A plugin
server is listed as `plugin:keenable:keenable`, and its tools are named
`mcp__plugin_keenable_keenable__search_web_pages`,
`mcp__plugin_keenable_keenable__fetch_page_content`,
`mcp__plugin_keenable_keenable__find_tools` and
`mcp__plugin_keenable_keenable__read_tool`.

## Links

- Docs: https://docs.keenable.ai/integrations/claude?utm_source=claude-plugin&utm_medium=registry
- Site: https://keenable.ai/?utm_source=claude-plugin&utm_medium=registry
- Privacy: https://keenable.ai/privacy

License: MIT
