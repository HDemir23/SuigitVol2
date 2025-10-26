import { existsSync, readFileSync } from 'fs';
import { join, relative, basename } from 'path';

export interface IgnorePattern {
  pattern: string;
  negate: boolean;
}

/**
 * Simple glob pattern matcher (supports *, ?, [abc])
 */
function globToRegex(glob: string): RegExp {
  const str = glob.replace(/\./g, '\\.');
  const regex = str
    .replace(/\*/g, '.*') // * matches anything
    .replace(/\?/g, '.'); // ? matches single char
  return new RegExp(`^${regex}$`);
}

export class GitSuiIgnore {
  private patterns: IgnorePattern[] = [];
  private baseDir: string;

  constructor(baseDir: string) {
    this.baseDir = baseDir;
    this.loadPatterns();
  }

  /**
   * Load patterns from .gitignore file
   */
  private loadPatterns(): void {
    const ignoreFile = join(this.baseDir, '.gitignore');

    if (!existsSync(ignoreFile)) {
      return; // No .gitignore file, all files allowed
    }

    try {
      const content = readFileSync(ignoreFile, 'utf-8');
      const lines = content.split('\n');

      for (const line of lines) {
        const trimmed = line.trim();

        // Skip empty lines and comments
        if (!trimmed || trimmed.startsWith('#')) {
          continue;
        }

        // Check for negation pattern
        const negate = trimmed.startsWith('!');
        const pattern = negate ? trimmed.slice(1).trim() : trimmed;

        if (pattern) {
          this.patterns.push({
            pattern,
            negate,
          });
        }
      }

      if (this.patterns.length > 0) {
        console.log(`📋 Loaded ${this.patterns.length} ignore patterns from .gitignore`);
      }
    } catch (error) {
      console.warn('Warning: Could not read .gitignore file:', error);
    }
  }

  /**
   * Check if a file should be ignored
   */
  shouldIgnore(filePath: string): boolean {
    // Get relative path from base directory
    const relativePath = relative(this.baseDir, filePath);

    // Check patterns
    let ignored = false;

    for (const { pattern, negate } of this.patterns) {
      // Support both file and directory patterns
      const normalizedPattern = pattern.endsWith('/') ? pattern.slice(0, -1) : pattern;

      // Check if pattern matches
      if (this.matchesPattern(relativePath, normalizedPattern)) {
        ignored = !negate; // If negate, flip the result
      } else if (this.matchesPattern(basename(filePath), normalizedPattern)) {
        // Also check against just the filename
        ignored = !negate;
      }
    }

    return ignored;
  }

  /**
   * Match a path against a pattern (supports glob patterns)
   */
  private matchesPattern(filePath: string, pattern: string): boolean {
    // Normalize path separators
    const normalizedPath = filePath.replace(/\\/g, '/');
    const normalizedPattern = pattern.replace(/\\/g, '/').toLowerCase();
    const normalizedPathLower = normalizedPath.toLowerCase();

    // Direct match
    if (normalizedPathLower === normalizedPattern) {
      return true;
    }

    // For directory patterns (ending with /)
    if (normalizedPattern.endsWith('/')) {
      const dirPattern = normalizedPattern.slice(0, -1);
      // Match if path starts with directory or contains it
      if (
        normalizedPathLower.startsWith(dirPattern + '/') ||
        normalizedPathLower.includes('/' + dirPattern + '/')
      ) {
        return true;
      }
    }

    // Simple glob pattern matching
    try {
      const regex = globToRegex(normalizedPattern);
      // Test full path
      if (regex.test(normalizedPathLower)) {
        return true;
      }
      // Test filename for patterns like *.txt
      const fileName = basename(normalizedPath).toLowerCase();
      if (regex.test(fileName)) {
        return true;
      }
    } catch {
      // Ignore regex errors
    }

    // Check if any path segment matches the pattern
    const pathSegments = normalizedPathLower.split('/');
    const patternSegments = normalizedPattern.split('/');

    for (let i = 0; i < pathSegments.length; i++) {
      for (let j = 0; j < patternSegments.length; j++) {
        if (patternSegments[j].includes('*') || patternSegments[j].includes('?')) {
          try {
            const regex = globToRegex(patternSegments[j]);
            if (regex.test(pathSegments[i])) {
              return true;
            }
          } catch {
            // Ignore
          }
        }
      }
    }

    return false;
  }

  /**
   * Filter file list based on ignore patterns
   */
  filterFiles(files: string[]): string[] {
    return files.filter((filePath) => !this.shouldIgnore(filePath));
  }

  /**
   * Get ignore patterns for display
   */
  getPatterns(): IgnorePattern[] {
    return [...this.patterns];
  }

  /**
   * Check if any patterns are loaded
   */
  hasPatterns(): boolean {
    return this.patterns.length > 0;
  }
}
