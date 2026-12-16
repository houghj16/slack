#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// In-memory mock workspace so the sample runs without a Slack token.
const users = [
  { id: "U001", name: "alice", real_name: "Alice Chen" },
  { id: "U002", name: "bob", real_name: "Bob Patel" },
  { id: "U003", name: "carol", real_name: "Carol Diaz" },
];

const channels = [
  { id: "C001", name: "general", topic: "Company-wide announcements" },
  { id: "C002", name: "engineering", topic: "Builds, deploys, and code talk" },
  { id: "C003", name: "random", topic: "Anything goes" },
];

let nextTs = 1;
const makeTs = () => `${Math.floor(Date.now() / 1000)}.${String(nextTs++).padStart(6, "0")}`;

const messages = {
  C001: [{ ts: makeTs(), user: "U001", text: "Welcome to the workspace!" }],
  C002: [
    { ts: makeTs(), user: "U002", text: "Deploy to staging is green." },
    { ts: makeTs(), user: "U003", text: "Nice, I'll start QA." },
  ],
  C003: [{ ts: makeTs(), user: "U003", text: "Anyone up for lunch?" }],
};

const findChannel = (idOrName) => {
  const key = idOrName.replace(/^#/, "");
  return channels.find((c) => c.id === key || c.name === key);
};

const userName = (id) => users.find((u) => u.id === id)?.name ?? id;

const text = (value) => ({
  content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }],
});

const error = (message) => ({ ...text(message), isError: true });

const server = new McpServer({ name: "slack", version: "1.0.0" });

server.registerTool(
  "list_channels",
  {
    title: "List channels",
    description: "List all channels in the Slack workspace.",
    inputSchema: {},
  },
  async () => text(channels)
);

server.registerTool(
  "list_users",
  {
    title: "List users",
    description: "List all users in the Slack workspace.",
    inputSchema: {},
  },
  async () => text(users)
);

server.registerTool(
  "get_channel_history",
  {
    title: "Get channel history",
    description: "Get recent messages from a channel.",
    inputSchema: {
      channel: z.string().describe("Channel ID or name, e.g. C002 or #engineering"),
      limit: z.number().int().min(1).max(100).default(10).describe("Max messages to return"),
    },
  },
  async ({ channel, limit }) => {
    const ch = findChannel(channel);
    if (!ch) return error(`Channel not found: ${channel}`);
    const history = (messages[ch.id] ?? [])
      .slice(-limit)
      .map((m) => ({ ...m, user_name: userName(m.user) }));
    return text({ channel: ch.name, messages: history });
  }
);

server.registerTool(
  "post_message",
  {
    title: "Post message",
    description: "Post a message to a channel.",
    inputSchema: {
      channel: z.string().describe("Channel ID or name"),
      text: z.string().min(1).describe("Message text"),
      thread_ts: z.string().optional().describe("Reply in a thread by passing the parent message ts"),
    },
  },
  async ({ channel, text: body, thread_ts }) => {
    const ch = findChannel(channel);
    if (!ch) return error(`Channel not found: ${channel}`);
    const msg = { ts: makeTs(), user: "U001", text: body, ...(thread_ts && { thread_ts }) };
    (messages[ch.id] ??= []).push(msg);
    return text({ ok: true, channel: ch.id, message: msg });
  }
);

server.registerTool(
  "add_reaction",
  {
    title: "Add reaction",
    description: "Add an emoji reaction to a message.",
    inputSchema: {
      channel: z.string().describe("Channel ID or name"),
      ts: z.string().describe("Timestamp of the message"),
      emoji: z.string().describe("Emoji name without colons, e.g. thumbsup"),
    },
  },
  async ({ channel, ts, emoji }) => {
    const ch = findChannel(channel);
    if (!ch) return error(`Channel not found: ${channel}`);
    const msg = messages[ch.id]?.find((m) => m.ts === ts);
    if (!msg) return error(`Message not found: ${ts}`);
    (msg.reactions ??= []).push(emoji);
    return text({ ok: true, message: msg });
  }
);

server.registerTool(
  "search_messages",
  {
    title: "Search messages",
    description: "Search messages across all channels (case-insensitive substring match).",
    inputSchema: { query: z.string().min(1).describe("Text to search for") },
  },
  async ({ query }) => {
    const q = query.toLowerCase();
    const results = Object.entries(messages).flatMap(([cid, list]) =>
      list
        .filter((m) => m.text.toLowerCase().includes(q))
        .map((m) => ({ channel: findChannel(cid).name, user_name: userName(m.user), ...m }))
    );
    return text({ query, count: results.length, results });
  }
);

server.registerResource(
  "channels",
  "slack://channels",
  { title: "Slack channels", description: "All channels in the workspace", mimeType: "application/json" },
  async (uri) => ({ contents: [{ uri: uri.href, text: JSON.stringify(channels, null, 2) }] })
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("Slack MCP server running on stdio");
