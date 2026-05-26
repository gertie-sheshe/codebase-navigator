import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { PathGuard } from "../guard.js";
import { Config } from "../config.js";
import { findRelevantFiles } from "../fs.js";

export function registerFindRelevantFilesTool(
  server: McpServer,
  guard: PathGuard,
  config: Config
) {
  server.registerTool(
    "find_relevant_files",
    {
      title: "Find relevant files",
      description:
        "Ranks files in the project by relevance to a natural language query using keyword frequency scoring. Use this when you want to know which files are most likely related to a topic or concept.",
      inputSchema: {
        query: z
          .string()
          .describe("Natural language question or topic to find files for"),
        limit: z
          .number()
          .optional()
          .default(10)
          .describe("Max number of results to return. Defaults to 10."),
      },
    },
    async ({ query, limit }) => {
      try {
        const root = guard.resolve(".");
        const results = findRelevantFiles(
          root,
          query,
          config.ignorePatterns,
          limit
        );

        if (results.length === 0) {
          return {
            content: [{ type: "text", text: `No relevant files found for: "${query}"` }],
          };
        }

        const lines = results.map((r, i) => {
          const relativePath = r.path.replace(root + "/", "");
          return `${i + 1}. ${relativePath} (score: ${r.score})`;
        });

        const summary = `Top ${results.length} files relevant to "${query}":\n\n`;
        return {
          content: [{ type: "text", text: summary + lines.join("\n") }],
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