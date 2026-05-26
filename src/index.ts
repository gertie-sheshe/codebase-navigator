import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { PathGuard } from "./guard.js";
import { registerListDirectoryTool } from "./tools/listDirectory.js";
import { registerReadFileTool } from "./tools/readFile.js";
import { registerGetFileTreeTool } from "./tools/getFileTree.js";
import { registerGetFileInfoTool } from "./tools/getFileInfo.js";
import { registerSearchFilesTool } from "./tools/searchFiles.js";
import { registerFindRelevantFilesTool } from "./tools/findRelevantFiles.js";

const config = loadConfig();
const guard = new PathGuard(config.projectRoot);

const server = new McpServer({
  name: "codebase-navigator",
  version: "1.0.0",
});

registerListDirectoryTool(server, guard, config);
registerReadFileTool(server, guard, config);
registerGetFileTreeTool(server, guard, config);
registerGetFileInfoTool(server, guard);
registerSearchFilesTool(server, guard, config);
registerFindRelevantFilesTool(server, guard, config);

const transport = new StdioServerTransport();
await server.connect(transport);