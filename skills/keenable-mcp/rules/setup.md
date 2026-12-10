# Set up the MCP server

Check your tool list for `search_web_pages` and `fetch_page_content`. If they are
missing, the Keenable MCP server is not connected. Ask the user before you change their
MCP config, then follow https://docs.keenable.ai/mcp-server.md for their client. The
short version:

| Client | Setup |
|---|---|
| Claude Code | `claude mcp add keenable --transport http https://api.keenable.ai/mcp --scope user` |
| Cursor | `{"mcpServers": {"keenable": {"type": "streamable-http", "url": "https://api.keenable.ai/mcp"}}}` in `~/.cursor/mcp.json` |
| Codex | `web_search = "disabled"` at the top of `~/.codex/config.toml`, then `[mcp_servers.keenable]` with `url = "https://api.keenable.ai/mcp-public"` |
| Clients that only start a stdio command | `npx -y @keenable/mcp` |

Most clients load MCP servers only when they start. Tell the user to restart or reload
the client, then check the tools in the new session (`/mcp` in Claude Code and Codex).

## API key

Search and fetch work without a key, on a free tier with per-IP rate limits. A key, or a
Keenable sign-in on `https://api.keenable.ai/mcp-oauth`, raises the limits and unlocks
the Monitors tools.

- The key goes in the server config as an `X-API-Key` header, or in `KEENABLE_API_KEY`
  for the stdio wrapper. The user adds it; you don't need to see it.
- Never ask the user to paste a key into the chat.

## Check the setup

Call `get_billing`. It is free. With a key it returns `account` with the balance; without
one, `account` is null and you are on the keyless tier.

## Monitors tools

`create_monitor`, `list_monitors`, `get_deliveries` and the other Monitors tools appear
when the connection has a key or sign-in and Monitors is on for the organization. A
`tools` query parameter in the server URL lists fewer: for example
`https://api.keenable.ai/mcp?tools=list_monitors,get_deliveries` gives an agent that only
reads deliveries.
