# Product Requirements Document
## Codebase Navigator — MCP Server

**Version:** 1.0  
**Status:** In development  
**Stack:** TypeScript, Node.js, MCP SDK

---

## Overview

Codebase Navigator is a Model Context Protocol (MCP) server that exposes a local project directory to an LLM in a controlled, safe, and useful way. Instead of pasting entire codebases into context, an LLM client (e.g. Claude Desktop) can navigate a project on demand — listing directories, reading files, searching by name or content, and retrieving a structural overview.

---

## Problem

When working with an LLM on a codebase, the current options are:
1. Paste files manually — tedious, error-prone, hits context limits fast
2. Use a full IDE agent — heavy, opinionated, not composable

There is no lightweight, programmable bridge between a local codebase and an LLM that gives the model just enough access to navigate intelligently.

---

## Goal

Build an MCP server that gives Claude selective, safe, read-only access to a project directory so it can answer questions, summarise architecture, locate relevant files, and assist with code — without ever being handed the whole codebase at once.

---

## Non-goals (v1.0)

- No write operations (no file creation, editing, or deletion)
- No embedding-based semantic search (planned for v2.0)
- No multi-project support (single root directory only)
- No authentication (local use only)
- No remote/SSE transport (stdio only)

---

## Users

Primary user: the developer running the server locally, using Claude Desktop or the MCP Inspector as the client.

---

## Functional Requirements

### Tools

| ID | Tool | Description |
|----|------|-------------|
| T1 | `list_directory` | List files and folders at a given path |
| T2 | `read_file` | Return the contents of a file |
| T3 | `search_files` | Search filenames and content by keyword or glob |
| T4 | `find_relevant_files` | Rank files by relevance to a natural language query |
| T5 | `get_file_tree` | Return a nested tree of the project from a root path |
| T6 | `get_file_info` | Return metadata for a file (size, extension, last modified) |

### Resources

| ID | Resource | URI pattern |
|----|----------|-------------|
| R1 | File contents | `file:///{relative_path}` |
| R2 | Directory listing | `dir:///{relative_path}` |

### Configuration

The server must accept a project root path at startup, either via:
- CLI argument: `node dist/index.js --root /path/to/project`
- Environment variable: `PROJECT_ROOT=/path/to/project`

---

## Non-functional Requirements

- **Safety:** All path inputs must be validated against the project root. Path traversal attempts must throw an error, never silently resolve.
- **Performance:** File reads under 1MB should return immediately. Files over 1MB should return a truncated response with a warning.
- **Reliability:** The server must not crash on bad input. All tools must return structured error messages, not unhandled exceptions.
- **Ignore rules:** Respect a default ignore list (`node_modules`, `.git`, `dist`, `coverage`). Allow custom overrides via config.

---

## Success Criteria

- All six tools work correctly in MCP Inspector
- Claude Desktop can connect and use the server to answer questions about a real project
- No path traversal vulnerabilities
- Clean TypeScript build with zero errors
- README documents setup and usage clearly
