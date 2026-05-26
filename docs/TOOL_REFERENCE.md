# Tool Reference
## Codebase Navigator — MCP Server

Complete reference for all tools and resources exposed by this server.

---

## Tools

### `list_directory`

Lists files and folders at a given path within the project.

**Input**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `path` | string | No | Relative path from project root. Defaults to `"."` (root) |

**Output**
Plain text listing of entries, one per line. Directories are suffixed with `/`.

**Example output**
```
src/
docs/
package.json
tsconfig.json
README.md
```

---

### `read_file`

Returns the contents of a file.

**Input**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `path` | string | Yes | Relative path to the file from project root |

**Output**
Raw file contents as text. If the file exceeds `MAX_FILE_SIZE_KB`, returns the first N lines with a truncation warning.

**Errors**
- File not found
- Path is a directory, not a file
- Path traversal attempt

---

### `get_file_tree`

Returns a nested tree structure of the project directory.

**Input**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `path` | string | No | `"."` | Root path for the tree |
| `depth` | number | No | `3` | Max depth to traverse |

**Output**
ASCII tree representation:
```
src/
├── index.ts
├── config.ts
├── guard.ts
├── fs.ts
└── tools/
    ├── listDirectory.ts
    └── readFile.ts
```

---

### `get_file_info`

Returns metadata about a file.

**Input**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `path` | string | Yes | Relative path to the file |

**Output**
```
Name:      index.ts
Extension: .ts
Size:      4.2 KB
Modified:  2024-01-15 14:32:01
Type:      file
```

---

### `search_files`

Searches for files matching a keyword or glob pattern, across filenames and optionally file contents.

**Input**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `query` | string | Yes | — | Search term (plain text or glob) |
| `include_contents` | boolean | No | `false` | Whether to search inside file contents |
| `extensions` | string[] | No | all | Limit to specific extensions e.g. `[".ts", ".md"]` |

**Output**
List of matching file paths with match context if `include_contents` is true.

---

### `find_relevant_files`

Ranks files in the project by relevance to a natural language query. Uses keyword frequency scoring across filenames and file contents.

**Input**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `query` | string | Yes | — | Natural language question or topic |
| `limit` | number | No | `10` | Max number of results to return |

**Output**
Ranked list of file paths with relevance scores:
```
1. src/guard.ts  (score: 12)
2. src/index.ts  (score: 8)
3. docs/ARCHITECTURE.md  (score: 5)
```

---

## Resources

### `file:///{path}`

Read any file in the project as an MCP resource.

**URI example:** `file:///src/index.ts`

**MIME type:** Detected from file extension. Defaults to `text/plain`.

---

### `dir:///{path}`

Read a directory listing as an MCP resource.

**URI example:** `dir:///src/tools`

**MIME type:** `text/plain`

---

## Error Responses

All tools return errors as structured responses rather than throwing. Error responses have `isError: true`.

| Error | Cause |
|-------|-------|
| `Path traversal attempt blocked` | Input path resolves outside PROJECT_ROOT |
| `File not found: {path}` | Path does not exist |
| `Not a file: {path}` | Path exists but is a directory |
| `File too large: {size}KB exceeds limit` | File over MAX_FILE_SIZE_KB (truncated response returned) |
| `Permission denied: {path}` | OS-level read permission error |
