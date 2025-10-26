import { readFileSync, writeFileSync, statSync, readdirSync } from 'fs';
import { join, relative } from 'path';
import { SuiClient } from '@mysten/sui/client';
import { execSync } from 'child_process';
import { config } from './config.js';
import { GitSuiIgnore } from './gitsuiignore.js';

export class WalrusService {
  private suiClient: SuiClient;
  private maxFileSize: number;
  private rateLimit: number;
  private uploadCount: Map<string, { count: number; resetTime: number }> = new Map();

  constructor() {
    // Initialize Sui client
    this.suiClient = new SuiClient({
      url: config.suiNetwork === 'testnet'
        ? 'https://fullnode.testnet.sui.io:443'
        : config.suiNetwork === 'mainnet'
        ? 'https://fullnode.mainnet.sui.io:443'
        : 'https://fullnode.devnet.sui.io:443',
    });

    this.maxFileSize = config.maxFileSizeMB * 1024 * 1024; // Convert to bytes
    this.rateLimit = config.uploadRateLimitPerHour;
  }

  /**
   * Check if walrus CLI is available
   */
  private checkWalrusCLI(): void {
    try {
      execSync('walrus --version', { stdio: 'ignore' });
    } catch (error) {
      throw new Error('Walrus CLI is not installed or not in PATH. Please install it first.');
    }
  }

  /**
   * Recursively get all files in a directory
   */
  private getAllFilesInDirectory(dirPath: string, baseDir?: string): string[] {
    const files: string[] = [];
    const basePath = baseDir || dirPath;

    try {
      const entries = readdirSync(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = join(dirPath, entry.name);
        if (entry.isDirectory()) {
          // Recursively get files from subdirectories
          files.push(...this.getAllFilesInDirectory(fullPath, basePath));
        } else if (entry.isFile()) {
          files.push(fullPath);
        }
      }
    } catch (error) {
      console.warn(`Warning: Could not read directory ${dirPath}:`, error);
    }

    return files;
  }

  /**
   * Check rate limit for user
   */
  private checkRateLimit(userId: string): void {
    const now = Date.now();
    const userLimit = this.uploadCount.get(userId);

    if (userLimit) {
      // Reset counter if hour has passed
      if (now - userLimit.resetTime > 60 * 60 * 1000) {
        userLimit.count = 0;
        userLimit.resetTime = now;
      }

      if (userLimit.count >= this.rateLimit) {
        throw new Error(`Rate limit exceeded. Maximum ${this.rateLimit} uploads per hour.`);
      }
    } else {
      this.uploadCount.set(userId, { count: 0, resetTime: now });
    }
  }

  /**
   * Check if path is a directory
   */
  isDirectory(filePath: string): boolean {
    try {
      const stats = statSync(filePath);
      return stats.isDirectory();
    } catch {
      return false;
    }
  }

  /**
   * Upload file to Walrus using CLI and return blob ID
   */
  async uploadFile(filePath: string, userId: string = 'default'): Promise<string> {
    // Check prerequisites
    this.checkWalrusCLI();

    // Check file size
    const fileSize = this.getFileSize(filePath);
    if (fileSize > this.maxFileSize) {
      throw new Error(`File size ${fileSize} bytes exceeds maximum allowed size of ${this.maxFileSize} bytes`);
    }

    // Check rate limit
    this.checkRateLimit(userId);

    try {
      console.log(`Uploading ${filePath} (${(fileSize / 1024 / 1024).toFixed(2)} MB) to Walrus...`);

      // Use walrus CLI to upload file (store for 5 epochs by default)
      const result = execSync(`walrus store "${filePath}" --epochs 5`, {
        encoding: 'utf8',
        timeout: 300000, // 5 minute timeout
      });

      // Parse blob ID from CLI output
      // Example output line: "Blob ID: LryBcNzDVmRmrW77TT4Xq0IJrlOgfqn9CEZF8A-aomE"
      const blobIdMatch = result.match(/Blob ID: ([^\s\n]+)/);
      if (!blobIdMatch) {
        throw new Error('Failed to parse blob ID from walrus CLI output');
      }

      const blobId = blobIdMatch[1];

      // Update rate limit counter
      const userLimit = this.uploadCount.get(userId)!;
      userLimit.count++;

      console.log(`File uploaded successfully. Blob ID: ${blobId}`);
      return blobId;
    } catch (error: any) {
      if (error.code === 'ETIMEDOUT') {
        throw new Error('Upload timed out. Please try again.');
      }
      console.error('Error uploading file to Walrus:', error.message);
      throw error;
    }
  }

  /**
   * Upload all files in a directory to Walrus
   */
  async uploadFolder(
    folderPath: string,
    userId: string = 'default'
  ): Promise<Array<{ filename: string; blobId: string; size: number }>> {
    // Check prerequisites
    this.checkWalrusCLI();

    // Get all files in the directory
    let allFiles = this.getAllFilesInDirectory(folderPath);

    if (allFiles.length === 0) {
      throw new Error('No files found in the specified directory');
    }

    // Apply .gitsuiignore filtering
    const ignorer = new GitSuiIgnore(folderPath);
    const ignoredCount = allFiles.length;
    allFiles = ignorer.filterFiles(allFiles);
    const filteredCount = ignoredCount - allFiles.length;

    if (allFiles.length === 0) {
      throw new Error(
        `All files were ignored by .gitignore. Found ${ignoredCount} files but ${filteredCount} were excluded.`
      );
    }

    console.log(`📦 Found ${allFiles.length} files to upload from ${folderPath}`);
    if (filteredCount > 0) {
      console.log(`⏭️  Skipped ${filteredCount} files based on .gitignore`);
    }

    const uploadedFiles: Array<{ filename: string; blobId: string; size: number }> = [];
    let successCount = 0;
    let failCount = 0;

    // Validate all files first
    const validFiles: Array<{ path: string; relative: string; size: number }> = [];

    for (const filePath of allFiles) {
      const relativePath = relative(folderPath, filePath);
      const fileSize = this.getFileSize(filePath);

      if (fileSize > this.maxFileSize) {
        console.warn(`⚠️  Skipping ${relativePath} - exceeds max file size (${fileSize} bytes)`);
        failCount++;
        continue;
      }

      validFiles.push({
        path: filePath,
        relative: relativePath,
        size: fileSize,
      });
    }

    console.log(`\n📤 Starting bulk upload of ${validFiles.length} files in parallel...`);

    // Upload all files in parallel
    const uploadPromises = validFiles.map((file) =>
      (async () => {
        try {
          // Check rate limit
          this.checkRateLimit(userId);

          const result = execSync(`walrus store "${file.path}" --epochs 5`, {
            encoding: 'utf8',
            timeout: 300000,
          });

          const blobIdMatch = result.match(/Blob ID: ([^\s\n]+)/);
          if (!blobIdMatch) {
            console.warn(`⚠️  Could not parse blob ID for ${file.relative}`);
            return null;
          }

          // Update rate limit counter
          const userLimit = this.uploadCount.get(userId)!;
          userLimit.count++;

          return {
            filename: file.relative,
            blobId: blobIdMatch[1],
            size: file.size,
          };
        } catch (error: any) {
          console.warn(`⚠️  Failed to upload ${file.relative}: ${error.message}`);
          return null;
        }
      })()
    );

    // Wait for all uploads to complete
    const results = await Promise.all(uploadPromises);

    // Process results
    for (const result of results) {
      if (result) {
        uploadedFiles.push(result);
        successCount++;
        console.log(`✅ ${result.filename}`);
      } else {
        failCount++;
      }
    }

    console.log(
      `\n📊 Upload Summary: ${successCount} successful, ${failCount} failed out of ${allFiles.length} files`
    );

    if (successCount === 0) {
      throw new Error('Failed to upload any files from the folder');
    }

    return uploadedFiles;
  }

  /**
   * Download file from Walrus using CLI
   */
  async downloadFile(blobId: string, outputPath: string): Promise<void> {
    try {
      console.log(`Downloading blob ${blobId} from Walrus...`);

      // Use walrus CLI to download file
      execSync(`walrus read "${blobId}" --out "${outputPath}"`, {
        encoding: 'utf8',
        timeout: 300000, // 5 minute timeout
      });

      console.log(`File downloaded successfully to ${outputPath}`);
    } catch (error) {
      console.error('Error downloading file from Walrus:', error);
      throw error;
    }
  }

  /**
   * Get Sui client instance
   */
  getSuiClient(): SuiClient {
    return this.suiClient;
  }

  /**
   * Get file size for rate limiting
   */
  getFileSize(filePath: string): number {
    const stats = statSync(filePath);
    return stats.size;
  }
}