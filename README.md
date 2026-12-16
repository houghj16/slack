# slack MCP server

A sample [Model Context Protocol](https://modelcontextprotocol.io) server that simulates a Slack workspace using in-memory mock data. It doesn't need a Slack token.

## Tools

| Tool | Description |
| --- | --- |
| `list_channels` | List all channels |
| `list_users` | List all users |
| `get_channel_history` | Get recent messages from a channel (`channel`, `limit`) |
| `post_message` | Post a message (`channel`, `text`, optional `thread_ts`) |
| `add_reaction` | Add an emoji reaction (`channel`, `ts`, `emoji`) |
| `search_messages` | Search messages across channels (`query`) |

Resource: `slack://channels`

## Run

```sh
npm install
npm start
```

## Use with VS Code

Add to `.vscode/mcp.json`:

```json
{
  "servers": {
    "slack": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/slack/index.js"]
    }
  }
}
```

Messages you post are kept in memory and reset when the server restarts.
