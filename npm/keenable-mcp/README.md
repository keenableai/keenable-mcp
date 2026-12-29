# keenable-mcp

The [Keenable](https://keenable.ai) MCP server: live web search and clean-markdown page fetch for AI agents.

This package installs [`@keenable/mcp`](https://www.npmjs.com/package/@keenable/mcp), the main package, and runs the same server over stdio. Clients that support remote MCP servers can connect to `https://api.keenable.ai/mcp` directly, with no package to install.

For clients that only start a command:

```json
{
  "mcpServers": {
    "keenable": { "command": "npx", "args": ["-y", "@keenable/mcp"] }
  }
}
```

Setup for each client: [docs.keenable.ai/mcp-server](https://docs.keenable.ai/mcp-server). Source: [github.com/keenableai/keenable-mcp](https://github.com/keenableai/keenable-mcp)
