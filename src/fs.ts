import fs from "fs";
import path from "path";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DirectoryEntry {
  name: string;
  type: "file" | "directory";
}

export interface FileMetadata {
  name: string;
  extension: string;
  sizeKb: number;
  modified: string;
  type: "file" | "directory";
}

export interface TreeNode {
  name: string;
  type: "file" | "directory";
  children?: TreeNode[];
}

export interface SearchMatch {
  path: string;
  matchType: "filename" | "content";
  excerpt?: string;
}

export interface RelevanceResult {
  path: string;
  score: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isIgnored(name: string, ignorePatterns: string[]): boolean {
  return ignorePatterns.some((pattern) => name === pattern || name.startsWith(pattern));
}

function formatDate(date: Date): string {
  return date.toISOString().replace("T", " ").substring(0, 19);
}

// ─── listDirectory ────────────────────────────────────────────────────────────

export function listDirectory(
  absolutePath: string,
  ignorePatterns: string[]
): DirectoryEntry[] {
  const entries = fs.readdirSync(absolutePath, { withFileTypes: true });

  return entries
    .filter((e) => !isIgnored(e.name, ignorePatterns))
    .map((e) => ({
      name: e.isDirectory() ? `${e.name}/` : e.name,
      type: (e.isDirectory() ? "directory" : "file") as "file" | "directory",
    }))
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
}

// ─── readFileContents ─────────────────────────────────────────────────────────

export function readFileContents(
  absolutePath: string,
  maxSizeKb: number
): { contents: string; truncated: boolean } {
  const stat = fs.statSync(absolutePath);
  const sizeKb = stat.size / 1024;

  if (sizeKb > maxSizeKb) {
    const maxBytes = maxSizeKb * 1024;
    const buffer = Buffer.alloc(maxBytes);
    const fd = fs.openSync(absolutePath, "r");
    fs.readSync(fd, buffer, 0, maxBytes, 0);
    fs.closeSync(fd);
    return { contents: buffer.toString("utf8"), truncated: true };
  }

  return { contents: fs.readFileSync(absolutePath, "utf8"), truncated: false };
}

// ─── getFileMetadata ──────────────────────────────────────────────────────────

export function getFileMetadata(absolutePath: string): FileMetadata {
  const stat = fs.statSync(absolutePath);
  const name = path.basename(absolutePath);

  return {
    name,
    extension: path.extname(name) || "(none)",
    sizeKb: Math.round((stat.size / 1024) * 100) / 100,
    modified: formatDate(stat.mtime),
    type: stat.isDirectory() ? "directory" : "file",
  };
}

// ─── getFileTree ──────────────────────────────────────────────────────────────

export function getFileTree(
  absolutePath: string,
  ignorePatterns: string[],
  maxDepth: number,
  currentDepth: number = 0
): TreeNode {
  const name = path.basename(absolutePath) || absolutePath;
  const stat = fs.statSync(absolutePath);

  if (!stat.isDirectory() || currentDepth >= maxDepth) {
    return { name, type: stat.isDirectory() ? "directory" : "file" };
  }

  const entries = fs.readdirSync(absolutePath, { withFileTypes: true });
  const children: TreeNode[] = entries
    .filter((e) => !isIgnored(e.name, ignorePatterns))
    .sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name);
    })
    .map((e) =>
      getFileTree(
        path.join(absolutePath, e.name),
        ignorePatterns,
        maxDepth,
        currentDepth + 1
      )
    );

  return { name, type: "directory", children };
}

export function renderTree(
  node: TreeNode,
  prefix: string = "",
  isLast: boolean = true
): string {
  const connector = prefix === "" ? "" : isLast ? "└── " : "├── ";
  const label = node.type === "directory" ? `${node.name}/` : node.name;
  let output = `${prefix}${connector}${label}\n`;

  if (node.children) {
    const childPrefix = prefix === "" ? "" : isLast ? prefix + "    " : prefix + "│   ";
    node.children.forEach((child, i) => {
      const last = i === node.children!.length - 1;
      output += renderTree(child, childPrefix, last);
    });
  }

  return output;
}

// ─── searchFiles ─────────────────────────────────────────────────────────────

export function searchFiles(
  root: string,
  query: string,
  ignorePatterns: string[],
  includeContents: boolean,
  extensions: string[]
): SearchMatch[] {
  const results: SearchMatch[] = [];
  const lowerQuery = query.toLowerCase();

  function walk(dir: string) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      if (isIgnored(entry.name, ignorePatterns)) continue;

      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }

      const ext = path.extname(entry.name);
      if (extensions.length > 0 && !extensions.includes(ext)) continue;

      if (entry.name.toLowerCase().includes(lowerQuery)) {
        results.push({ path: fullPath, matchType: "filename" });
        continue;
      }

      if (includeContents) {
        try {
          const stat = fs.statSync(fullPath);
          if (stat.size > 1024 * 1024) continue;

          const contents = fs.readFileSync(fullPath, "utf8");
          const lowerContents = contents.toLowerCase();
          const idx = lowerContents.indexOf(lowerQuery);

          if (idx !== -1) {
            const start = Math.max(0, idx - 40);
            const end = Math.min(contents.length, idx + query.length + 40);
            const excerpt = `...${contents.slice(start, end).replace(/\n/g, " ")}...`;
            results.push({ path: fullPath, matchType: "content", excerpt });
          }
        } catch {
          // Skip unreadable files silently
        }
      }
    }
  }

  walk(root);
  return results;
}

// ─── findRelevantFiles ────────────────────────────────────────────────────────

export function findRelevantFiles(
  root: string,
  query: string,
  ignorePatterns: string[],
  limit: number
): RelevanceResult[] {
  const keywords = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const scores = new Map<string, number>();

  function walk(dir: string) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      if (isIgnored(entry.name, ignorePatterns)) continue;

      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }

      let score = 0;
      const lowerName = entry.name.toLowerCase();

      for (const keyword of keywords) {
        if (lowerName.includes(keyword)) score += 5;
      }

      try {
        const stat = fs.statSync(fullPath);
        if (stat.size > 1024 * 512) {
          scores.set(fullPath, score);
          continue;
        }

        const contents = fs.readFileSync(fullPath, "utf8").toLowerCase();
        for (const keyword of keywords) {
          let pos = 0;
          while ((pos = contents.indexOf(keyword, pos)) !== -1) {
            score++;
            pos += keyword.length;
          }
        }
      } catch {
        // Skip unreadable files
      }

      if (score > 0) scores.set(fullPath, score);
    }
  }

  walk(root);

  return Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([filePath, score]) => ({ path: filePath, score }));
}