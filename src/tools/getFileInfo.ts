import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { PathGuard } from "../guard.js";
import { getFileMetadata } from "../fs.js";
import fs from "fs";

export function registerGetFileInfoTool(
  server: McpServer,
  guard: PathGuard,
) {
  server.registerTool(
    "get_file_info",
    {
      title: "Get file info",
      description:
        "Returns metadata about a file or directory — name, extension, size, last modified date, and type.",
      inputSchema: {
        path: z.string().describe("Relative path to the file from project root"),
      },
    },
    async ({ path }) => {
      try {
        const absolutePath = guard.resolve(path);

        if (!fs.existsSync(absolutePath)) {
          return {
            content: [{ type: "text", text: `Error: Path not found: ${path}` }],
            isError: true,
          };
        }

        const meta = getFileMetadata(absolutePath);

        const output = [
          `Name:      ${meta.name}`,
          `Extension: ${meta.extension}`,
          `Size:      ${meta.sizeKb} KB`,
          `Modified:  ${meta.modified}`,
          `Type:      ${meta.type}`,
        ].join("\n");

        return {
          content: [{ type: "text", text: output }],
        };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        return {
          content: [{ type: "text", text: `Error: ${message}` }],
          isError: true,
        };
      }
    }
  );
}