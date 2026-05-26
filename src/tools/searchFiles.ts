import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { PathGuard } from "../guard.js";
import { Config } from "../config.js";
import { searchFiles } from "../fs.js";

export function registerSearchFilesTool(
  server: McpServer,
  guard: PathGuard,
  config: Config
) {
  server.registerTool(
    "search_files",
    {
      title: "Search files",
      description:
        "Search for files matching a keyword across filenames and optionally file contents. Use this to locate where something is defined or referenced in the project.",
      inputSchema: {
        query: z.string().describe("Search term to look for"),
        include_contents: z
          .boolean()
          .optional()
          .default(false)
          .describe("Whether to search inside file contents. Defaults to false."),
        extensions: z
          .array(z.string())
          .optional()
          .default([])
          .describe("Limit results to specific extensions e.g. [\".ts\", \".md\"]. Leave empty for all files."),
      },
    },
    async ({ query, include_contents, extensions }) => {
      try {
        const root = guard.resolve(".");
        const matches = searchFiles(
          root,
          query,
          config.ignorePatterns,
          include_contents,
          extensions
        );

        if (matches.length === 0) {
          return {
            content: [{ type: "text", text: `No matches found for: "${query}"` }],
          };
        }

        const lines = matches.map((m) => {
          const relativePath = m.path.replace(root + "/", "");
          if (m.matchType === "content" && m.excerpt) {
            return `[${m.matchType}] ${relativePath}\n          ${m.excerpt}`;
          }
          return `[${m.matchType}] ${relativePath}`;
        });

        const summary = `Found ${matches.length} match${matches.length === 1 ? "" : "es"} for "${query}":\n\n`;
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