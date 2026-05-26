# Architecture
## Codebase Navigator — MCP Server

---

## Overview

Codebase Navigator is a single-process Node.js MCP server that communicates over stdio. It has no HTTP layer, no database, and no external dependencies beyond the MCP SDK and Zod. All state is derived from the filesystem at request time.

---

## System Diagram

```
┌─────────────────────────────────────────────────────┐
│                   MCP Client                        │
│         (Claude Desktop / MCP Inspector)            │
└────────────────────┬────────────────────────────────┘
                     │  stdio (JSON-RPC)
                     │
┌────────────────────▼────────────────────────────────┐
│              MCP SDK Transport Layer                │
│              (StdioServerTransport)                 │
├─────────────────────────────────────────────────────┤
│                   McpServer                         │
│                                                     │
│   ┌─────────────┐        ┌──────────────────────┐  │
│   │    Tools    │        │      Resources        │  │
│   │─────────────│        │──────────────────────│  │
│   │ list_dir    │        │ file:///path          │  │
│   │ read_file   │        │ dir:///path           │  │
│   │ search      │        └──────────────────────┘  │
│   │ find_rel    │                                   │
│   │ file_tree   │                                   │
│   │ file_info   │                                   │
│   └──────┬──────┘                                   │
└──────────┼──────────────────────────────────────────┘
           │
┌──────────▼──────────────────────────────────────────┐
│               Filesystem Layer                      │
│                                                     │
│   ┌──────────────┐     ┌───────────────────────┐   │
│   │  PathGuard   │     │     FileSystem utils   │   │
│   │  (safety)    │     │  (read, list, search)  │   │
│   └──────────────┘     └───────────────────────┘   │
│                                                     │
│              PROJECT_ROOT (scoped)                  │
└─────────────────────────────────────────────────────┘
```

---

## Module Structure

```
src/
├── index.ts          # Entry point — creates server, registers tools/resources, connects transport
├── config.ts         # Reads PROJECT_ROOT from CLI args or env, validates it exists
├── guard.ts          # PathGuard — safe path resolution, traversal prevention
├── fs.ts             # Filesystem utilities — read, list, tree, search, metadata
└── tools/
    ├── listDirectory.ts
    ├── readFile.ts
    ├── searchFiles.ts
    ├── findRelevantFiles.ts
    ├── getFileTree.ts
    └── getFileInfo.ts
```

Each tool lives in its own file and exports a registration function:

```typescript
// tools/readFile.ts
export function registerReadFileTool(server: McpServer, guard: PathGuard) { ... }
```

`index.ts` imports and calls all registration functions. This keeps the entry point clean and makes each tool independently testable.

---

## Key Design Decisions

### 1. PathGuard is the single security boundary

Every file operation must go through `PathGuard.resolve(userInput)` before touching the filesystem. It:
- Resolves the input relative to `PROJECT_ROOT`
- Throws if the resolved path does not start with `PROJECT_ROOT`
- Is tested independently of the tools

No tool should ever call `fs.*` with a raw user-supplied string.

### 2. Tools are stateless

Tools do not cache or store anything. Every call reads fresh from disk. This keeps the implementation simple and correct. Caching is a v2 concern.

### 3. Errors are returned, not thrown

Tools catch all filesystem errors and return them as structured MCP responses:

```typescript
return {
  content: [{ type: "text", text: `Error: ${err.message}` }],
  isError: true,
};
```

The server process never crashes due to a bad tool call.

### 4. Large file protection

`read_file` checks file size before reading. Files over 1MB return a truncated response with a warning. The threshold is configurable via `MAX_FILE_SIZE_KB` env variable (default: 1024).

### 5. Default ignore list

The following are always excluded from listings, trees, and searches:

```
node_modules/  .git/  dist/  build/  coverage/  .next/  .cache/
```

---

## Data Flow — Tool Call

```
Client sends tool call
  → SDK deserialises JSON-RPC message
    → McpServer routes to registered tool handler
      → Handler calls PathGuard.resolve(input.path)
        → PathGuard validates, returns safe absolute path
          → fs utility reads from disk
            → Handler formats result
              → Returns { content: [...] }
                → SDK serialises and writes to stdout
                  → Client receives response
```

---

## Configuration

| Variable | Source | Default | Description |
|----------|--------|---------|-------------|
| `PROJECT_ROOT` | env or `--root` CLI arg | required | Absolute path to the project to navigate |
| `MAX_FILE_SIZE_KB` | env | `1024` | File size limit before truncation |
| `IGNORE_PATTERNS` | env (comma-separated) | see above | Additional patterns to exclude |

---

## v2 Planned Extensions

- Embedding-based `find_relevant_files` using a local model
- LanceDB or Chroma for vector storage
- File watcher to keep index fresh
- Multi-root support
