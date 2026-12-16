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

## Install as a plugin marketplace

This repo is a Copilot plugin marketplace (`.github/plugin/marketplace.json`) with one plugin, `slack`.

**Copilot CLI**

```sh
copilot plugin marketplace add houghj16/slack
copilot plugin install slack@slack
```

**VS Code**: run **Chat: Install Plugin From Source** and enter `https://github.com/houghj16/slack`, or add the repo to the `chat.plugins.marketplaces` setting.

The plugin runs a pre-bundled server (`plugins/slack/server/index.js`), so installing it doesn't need `npm install`. You only need Node.js 18 or later.

## Repo layout

```text
.github/plugin/marketplace.json   marketplace catalog
plugins/slack/plugin.json         plugin manifest (Agent Plugins 1.0)
plugins/slack/mcp.json            MCP server config
plugins/slack/server/index.js     bundled server (generated)
src/index.js                      server source
```

## Develop

```sh
npm install
npm start        # run from source
npm run build    # rebuild plugins/slack/server/index.js
```

Messages you post are kept in memory and reset when the server restarts.
