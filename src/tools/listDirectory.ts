import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { PathGuard } from "../guard.js";
import { Config } from "../config.js";
import { listDirectory } from "../fs.js";

export function registerListDirectoryTool(
  server: McpServer,
  guard: PathGuard,
  config: Config
) {
  server.registerTool(
    "list_directory",
    {
      title: "List directory",
      description:
        "List the files and folders at a given path within the project. Defaults to the project root if no path is given.",
      inputSchema: {
        path: z
          .string()
          .optional()
          .default(".")
          .describe("Relative path from project root. Defaults to '.' (root)"),
      },
    },
    async ({ path }) => {
      try {
        const absolutePath = guard.resolve(path);
        const entries = listDirectory(absolutePath, config.ignorePatterns);

        if (entries.length === 0) {
          return {
            content: [{ type: "text", text: "Directory is empty." }],
          };
        }

        const lines = entries.map((e) => e.name);
        return {
          content: [{ type: "text", text: lines.join("\n") }],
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