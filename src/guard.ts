import path from "path";

export class PathGuard {
  private readonly root: string;

  constructor(projectRoot: string) {
    this.root = path.resolve(projectRoot);
  }

  /**
   * Resolves a user-supplied relative path against the project root.
   * Throws if the resolved path escapes the root — prevents path traversal.
   */
  resolve(userInput: string): string {
    // Treat empty or "." as the root itself
    const input = !userInput || userInput === "." ? "" : userInput;
    const resolved = path.resolve(this.root, input);

    if (!resolved.startsWith(this.root)) {
      throw new Error(
        `Path traversal attempt blocked: "${userInput}" resolves outside project root`
      );
    }

    return resolved;
  }

  /**
   * Returns the path relative to the project root, for display purposes.
   */
  relative(absolutePath: string): string {
    return path.relative(this.root, absolutePath) || ".";
  }

  get projectRoot(): string {
    return this.root;
  }
}
