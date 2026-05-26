import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { PathGuard } from "./guard.js";

const config = loadConfig();
const guard = new PathGuard(config.projectRoot);

const server = new McpServer({
  name: "codebase-navigator",
  version: "1.0.0",
});

// Tools and resources will be registered here in upcoming milestones

const transport = new StdioServerTransport();
await server.connect(transport);
