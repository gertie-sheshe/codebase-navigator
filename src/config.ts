import fs from "fs";
import path from "path";

export interface Config {
  projectRoot: string;
  maxFileSizeKb: number;
  ignorePatterns: string[];
}

const DEFAULT_IGNORE_PATTERNS = [
  "node_modules",
  ".git",
  "dist",
  "build",
  "coverage",
  ".next",
  ".cache",
];

function resolveProjectRoot(): string {
  // Check for --root CLI argument first
  const rootFlagIndex = process.argv.indexOf("--root");
  if (rootFlagIndex !== -1 && process.argv[rootFlagIndex + 1]) {
    return path.resolve(process.argv[rootFlagIndex + 1]);
  }

  // Fall back to PROJECT_ROOT env variable
  if (process.env.PROJECT_ROOT) {
    return path.resolve(process.env.PROJECT_ROOT);
  }

  // Fall back to current working directory
  return process.cwd();
}

export function loadConfig(): Config {
  const projectRoot = resolveProjectRoot();

  if (!fs.existsSync(projectRoot)) {
    throw new Error(`PROJECT_ROOT does not exist: ${projectRoot}`);
  }

  if (!fs.statSync(projectRoot).isDirectory()) {
    throw new Error(`PROJECT_ROOT is not a directory: ${projectRoot}`);
  }

  const maxFileSizeKb = process.env.MAX_FILE_SIZE_KB
    ? parseInt(process.env.MAX_FILE_SIZE_KB, 10)
    : 1024;

  const ignorePatterns = process.env.IGNORE_PATTERNS
    ? [...DEFAULT_IGNORE_PATTERNS, ...process.env.IGNORE_PATTERNS.split(",").map((p) => p.trim())]
    : DEFAULT_IGNORE_PATTERNS;

  return { projectRoot, maxFileSizeKb, ignorePatterns };
}
