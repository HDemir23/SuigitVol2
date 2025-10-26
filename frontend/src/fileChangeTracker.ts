import { existsSync, readFileSync, writeFileSync } from 'fs';
import { join, relative } from 'path';
import * as crypto from 'crypto';

export interface FileState {
  [filename: string]: string; // filename -> hash
}

export interface GitSuiState {
  lastCommit: string; // commit message or timestamp
  files: FileState;
  lastCommitTime: number;
}

export interface FileDiff {
  added: string[]; // Yeni dosyalar
  modified: string[]; // Değiştirilen dosyalar
  deleted: string[]; // Silinen dosyalar
  unchanged: string[]; // Değişmemiş dosyalar
}

export class FileChangeTracker {
  private baseDir: string;
  private stateFilePath: string;
  private lastState: GitSuiState | null = null;

  constructor(baseDir: string) {
    this.baseDir = baseDir;
    this.stateFilePath = join(baseDir, '.gitsuistate');
    this.loadState();
  }

  /**
   * Hash bir dosyanın içeriğini
   */
  private hashFile(filePath: string): string {
    try {
      const content = readFileSync(filePath);
      return crypto.createHash('sha256').update(content).digest('hex');
    } catch {
      return '';
    }
  }

  /**
   * Önceki state'i yükle
   */
  private loadState(): void {
    if (!existsSync(this.stateFilePath)) {
      this.lastState = null;
      return;
    }

    try {
      const content = readFileSync(this.stateFilePath, 'utf-8');
      this.lastState = JSON.parse(content);
    } catch (error) {
      console.warn('Warning: Could not parse .gitsuistate file:', error);
      this.lastState = null;
    }
  }

  /**
   * Mevcut dosyaların hash'lerini al
   */
  private getCurrentFileHashes(filePaths: string[]): FileState {
    const hashes: FileState = {};

    for (const filePath of filePaths) {
      const relativePath = relative(this.baseDir, filePath);
      hashes[relativePath] = this.hashFile(filePath);
    }

    return hashes;
  }

  /**
   * Dosya farkını hesapla
   */
  calculateDiff(currentFiles: string[]): FileDiff {
    const currentHashes = this.getCurrentFileHashes(currentFiles);
    const lastFiles = this.lastState?.files || {};

    const added: string[] = [];
    const modified: string[] = [];
    const unchanged: string[] = [];

    // Mevcut dosyaları kontrol et
    for (const [filename, currentHash] of Object.entries(currentHashes)) {
      if (!(filename in lastFiles)) {
        // Yeni dosya
        added.push(filename);
      } else if (lastFiles[filename] !== currentHash) {
        // Değiştirilmiş dosya
        modified.push(filename);
      } else {
        // Değişmemiş dosya
        unchanged.push(filename);
      }
    }

    // Silinen dosyaları kontrol et
    const deleted: string[] = [];
    for (const filename of Object.keys(lastFiles)) {
      if (!(filename in currentHashes)) {
        deleted.push(filename);
      }
    }

    return { added, modified, deleted, unchanged };
  }

  /**
   * State'i kaydet (commit sonrası)
   */
  saveState(currentFiles: string[], commitMessage: string): void {
    const currentHashes = this.getCurrentFileHashes(currentFiles);

    const newState: GitSuiState = {
      lastCommit: commitMessage,
      files: currentHashes,
      lastCommitTime: Date.now(),
    };

    try {
      writeFileSync(this.stateFilePath, JSON.stringify(newState, null, 2));
      this.lastState = newState;
      console.log(`✅ State saved to .gitsuistate`);
    } catch (error) {
      console.error('Error saving state:', error);
    }
  }

  /**
   * Diff'i güzel formatla göster
   */
  displayDiff(diff: FileDiff): void {
    console.log('\n📝 Changes:');

    if (diff.added.length > 0) {
      console.log(`\n  ✨ Added (${diff.added.length}):`);
      diff.added.forEach((file) => console.log(`    + ${file}`));
    }

    if (diff.modified.length > 0) {
      console.log(`\n  📝 Modified (${diff.modified.length}):`);
      diff.modified.forEach((file) => console.log(`    ~ ${file}`));
    }

    if (diff.deleted.length > 0) {
      console.log(`\n  🗑️  Deleted (${diff.deleted.length}):`);
      diff.deleted.forEach((file) => console.log(`    - ${file}`));
    }

    if (diff.unchanged.length > 0) {
      console.log(
        `\n  ✓ Unchanged (${diff.unchanged.length} files not shown)`
      );
    }

    console.log();
  }

  /**
   * Dosyalar değişti mi kontrol et
   */
  hasChanges(currentFiles: string[]): boolean {
    if (!this.lastState) {
      return true; // İlk commit
    }

    const diff = this.calculateDiff(currentFiles);
    return diff.added.length > 0 || diff.modified.length > 0 || diff.deleted.length > 0;
  }

  /**
   * Son commit bilgisini al
   */
  getLastCommitInfo(): GitSuiState | null {
    return this.lastState;
  }

  /**
   * State'i sıfırla (debug için)
   */
  resetState(): void {
    if (existsSync(this.stateFilePath)) {
      try {
        const fs = require('fs');
        fs.unlinkSync(this.stateFilePath);
        this.lastState = null;
        console.log('✅ State reset');
      } catch (error) {
        console.error('Error resetting state:', error);
      }
    }
  }
}
