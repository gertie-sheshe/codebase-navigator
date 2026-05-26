import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { PathGuard } from "./guard.js";
import { registerListDirectoryTool } from "./tools/listDirectory.js";
import { registerReadFileTool } from "./tools/readFile.js";
import { registerGetFileTreeTool } from "./tools/getFileTree.js";
import { registerGetFileInfoTool } from "./tools/getFileInfo.js";
import { registerSearchFilesTool } from "./tools/searchFiles.js";
import { registerFindRelevantFilesTool } from "./tools/findRelevantFiles.js";
import { readFileContents, listDirectory } from "./fs.js";
import path from "path";
import fs from "fs";

const config = loadConfig();
const guard = new PathGuard(config.projectRoot);

const server = new McpServer({
  name: "codebase-navigator",
  version: "1.0.0",
});

// ─── Tools ────────────────────────────────────────────────────────────────────

registerListDirectoryTool(server, guard, config);
registerReadFileTool(server, guard, config);
registerGetFileTreeTool(server, guard, config);
registerGetFileInfoTool(server, guard);
registerSearchFilesTool(server, guard, config);
registerFindRelevantFilesTool(server, guard, config);

// ─── Resources ────────────────────────────────────────────────────────────────

const MIME_TYPES: Record<string, string> = {
  ".ts": "text/plain",
  ".tsx": "text/plain",
  ".js": "text/javascript",
  ".jsx": "text/javascript",
  ".json": "application/json",
  ".md": "text/markdown",
  ".html": "text/html",
  ".css": "text/css",
  ".txt": "text/plain",
  ".yaml": "text/yaml",
  ".yml": "text/yaml",
  ".env": "text/plain",
  ".sh": "text/plain",
};

// file:///relative/path → returns file contents
server.registerResource(
  "file",
  new ResourceTemplate("file:///{path}", { list: undefined }),
  {
    title: "Project file",
    description: "Read any file in the project by its relative path.",
  },
  async (uri, { path: filePath }) => {
    // const resolved = Array.isArray(filePath) ? filePath[0] : filePath;
    const resolved = decodeURIComponent(Array.isArray(filePath) ? filePath[0] : filePath);

    try {
      const absolutePath = guard.resolve(resolved);

      if (!fs.existsSync(absolutePath)) {
        throw new Error(`File not found: ${resolved}`);
      }

      if (fs.statSync(absolutePath).isDirectory()) {
        throw new Error(`Not a file: ${resolved} is a directory. Use dir:/// instead.`);
      }

      const { contents, truncated } = readFileContents(absolutePath, config.maxFileSizeKb);
      const mimeType = MIME_TYPES[path.extname(absolutePath).toLowerCase()] ?? "text/plain";
      const warning = truncated
        ? `\n\n⚠️ File truncated — showing first ${config.maxFileSizeKb}KB.`
        : "";

      return {
        contents: [{ uri: uri.href, mimeType, text: contents + warning }],
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(message);
    }
  }
);

// dir:///relative/path → returns directory listing
server.registerResource(
  "directory",
  new ResourceTemplate("dir:///{path}", { list: undefined }),
  {
    title: "Project directory",
    description: "Read a directory listing by its relative path.",
  },
  async (uri, { path: dirPath }) => {
    // const resolved = Array.isArray(dirPath) ? dirPath[0] : dirPath;
    const resolved = decodeURIComponent(Array.isArray(dirPath) ? dirPath[0] : dirPath);

    try {
      const absolutePath = guard.resolve(resolved);

      if (!fs.existsSync(absolutePath)) {
        throw new Error(`Directory not found: ${resolved}`);
      }

      if (!fs.statSync(absolutePath).isDirectory()) {
        throw new Error(`Not a directory: ${resolved}`);
      }

      const entries = listDirectory(absolutePath, config.ignorePatterns);
      const text = entries.map((e) => e.name).join("\n");

      return {
        contents: [{ uri: uri.href, mimeType: "text/plain", text }],
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(message);
    }
  }
);

// ─── Transport ────────────────────────────────────────────────────────────────

const transport = new StdioServerTransport();
await server.connect(transport);