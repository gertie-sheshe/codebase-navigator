import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { PathGuard } from "../guard.js";
import { Config } from "../config.js";
import { readFileContents } from "../fs.js";
import fs from "fs";

export function registerReadFileTool(
  server: McpServer,
  guard: PathGuard,
  config: Config
) {
  server.registerTool(
    "read_file",
    {
      title: "Read file",
      description:
        "Returns the contents of a file. Use this to read source code, config files, or documentation within the project.",
      inputSchema: {
        path: z.string().describe("Relative path to the file from project root"),
      },
    },
    async ({ path }) => {
      try {
        const absolutePath = guard.resolve(path);

        if (!fs.existsSync(absolutePath)) {
          return {
            content: [{ type: "text", text: `Error: File not found: ${path}` }],
            isError: true,
          };
        }

        const stat = fs.statSync(absolutePath);
        if (stat.isDirectory()) {
          return {
            content: [{ type: "text", text: `Error: Not a file: ${path} is a directory. Use list_directory instead.` }],
            isError: true,
          };
        }

        const { contents, truncated } = readFileContents(
          absolutePath,
          config.maxFileSizeKb
        );

        const warning = truncated
          ? `\n\n⚠️ File truncated — showing first ${config.maxFileSizeKb}KB of a larger file.`
          : "";

        return {
          content: [{ type: "text", text: `${contents}${warning}` }],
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