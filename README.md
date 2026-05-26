# Codebase Navigator

An MCP server that gives Claude safe, read-only access to a local project directory. Instead of pasting files into context manually, Claude can navigate your project on demand — listing directories, reading files, searching by keyword, and finding relevant files for any topic.

Built with TypeScript and the MCP SDK.

---

## Features

- **List directories** — browse the project structure
- **Read files** — fetch file contents with large-file protection
- **File tree** — get an ASCII tree of the project at any depth
- **File info** — metadata: size, extension, last modified
- **Search files** — keyword search across filenames and file contents
- **Find relevant files** — ranks files by relevance to a natural language query
- **Resources** — read files and directories via `file:///` and `dir:///` URIs

---

## Setup

```bash
git clone https://github.com/your-username/codebase-navigator.git
cd codebase-navigator
npm install
npm run build
```

---

## Configuration

| Variable | How to set | Default | Description |
|----------|-----------|---------|-------------|
| `PROJECT_ROOT` | env or `--root` flag | current directory | Absolute path to the project to navigate |
| `MAX_FILE_SIZE_KB` | env | `1024` | File size limit before truncation |
| `IGNORE_PATTERNS` | env (comma-separated) | see below | Additional patterns to exclude |

**Default ignore list:** `node_modules`, `.git`, `dist`, `build`, `coverage`, `.next`, `.cache`

---

## Test with MCP Inspector

```bash
# Point at your own project
PROJECT_ROOT=/path/to/your/project npm run inspect

# Or use --root flag
npm run inspect -- --root /path/to/your/project
```

This opens a browser UI where you can call every tool and read resources directly — no Claude Desktop needed.

---

## Connect to Claude Desktop

1. Build the project: `npm run build`
2. Open your Claude Desktop config file:
   - **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
   - **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
3. Add this inside the `mcpServers` object:

```json
{
  "mcpServers": {
    "codebase-navigator": {
      "command": "node",
      "args": ["/absolute/path/to/codebase-navigator/dist/index.js", "--root", "/absolute/path/to/project/you/want/to/navigate"],
      "env": {
        "MAX_FILE_SIZE_KB": "1024"
      }
    }
  }
}
```

4. Restart Claude Desktop
5. Look for the 🔌 tools icon in the chat input — your tools will be listed there

---

## Tools

| Tool | Description |
|------|-------------|
| `list_directory` | List files and folders at a path. Defaults to project root. |
| `read_file` | Return file contents. Truncates files over `MAX_FILE_SIZE_KB`. |
| `get_file_tree` | ASCII tree of the project. Configurable depth (default: 3). |
| `get_file_info` | File metadata — name, extension, size, last modified, type. |
| `search_files` | Search filenames and optionally file contents by keyword. |
| `find_relevant_files` | Rank files by relevance to a natural language query. |

## Resources

| URI | Description |
|-----|-------------|
| `file:///relative/path` | Read a file by relative path |
| `dir:///relative/path` | Read a directory listing by relative path |

---

## Example Claude prompts

Once connected to Claude Desktop, try:

- *"What's the overall structure of this project?"*
- *"Find all files related to authentication"*
- *"Read the config file and explain what each option does"*
- *"Which files would I need to change to add a new tool?"*
- *"Search for all usages of PathGuard"*

---

## Project structure
src/
├── index.ts              # Entry point — server, tools, resources, transport
├── config.ts             # Config loader (PROJECT_ROOT, env vars, CLI args)
├── guard.ts              # PathGuard — path traversal prevention
├── fs.ts                 # Filesystem utilities (read, list, tree, search)
└── tools/
├── listDirectory.ts
├── readFile.ts
├── getFileTree.ts
├── getFileInfo.ts
├── searchFiles.ts
└── findRelevantFiles.ts
docs/
├── PRD.md
├── ARCHITECTURE.md
├── BUILD_PLAN.md
└── TOOL_REFERENCE.md

---

## Security

All file access goes through `PathGuard` which resolves user-supplied paths against the project root and throws on any attempt to escape it. The server is read-only — no tool or resource can write, create, or delete files.

---

## Docs

- [PRD](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Build Plan](docs/BUILD_PLAN.md)
- [Tool Reference](docs/TOOL_REFERENCE.md)

---

## Roadmap

- [ ] Embedding-based semantic search for `find_relevant_files`
- [ ] LanceDB / Chroma vector storage
- [ ] File watcher to keep index fresh
- [ ] Multi-root support