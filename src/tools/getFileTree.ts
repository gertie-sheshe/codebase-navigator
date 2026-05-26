import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { PathGuard } from "../guard.js";
import { Config } from "../config.js";
import { getFileTree, renderTree } from "../fs.js";
import fs from "fs";

export function registerGetFileTreeTool(
  server: McpServer,
  guard: PathGuard,
  config: Config
) {
  server.registerTool(
    "get_file_tree",
    {
      title: "Get file tree",
      description:
        "Returns a nested ASCII tree of the project directory. Useful for understanding overall project structure at a glance.",
      inputSchema: {
        path: z
          .string()
          .optional()
          .default(".")
          .describe("Root path for the tree. Defaults to project root."),
        depth: z
          .number()
          .optional()
          .default(3)
          .describe("Max depth to traverse. Defaults to 3."),
      },
    },
    async ({ path, depth }) => {
      try {
        const absolutePath = guard.resolve(path);

        if (!fs.existsSync(absolutePath)) {
          return {
            content: [{ type: "text", text: `Error: Path not found: ${path}` }],
            isError: true,
          };
        }

        const tree = getFileTree(absolutePath, config.ignorePatterns, depth);
        const rendered = renderTree(tree);

        return {
          content: [{ type: "text", text: rendered }],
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