import { SuiClient } from '@mysten/sui/client';
import { Transaction } from '@mysten/sui/transactions';
import { WalrusService } from './walrus.js';
import { config, ConfigManager } from './config.js';
import { existsSync } from 'fs';

export interface RepositoryData {
  id: string;
  owner: string;
  name: string;
  description: string;
  collaborators: string[];
  files: FileData[];
  commits: CommitData[];
  createdAt: number;
}

export interface FileData {
  id: string;
  filename: string;
  blobId: string;
  size: number;
  uploadedAt: number;
  uploader: string;
}

export interface CommitData {
  id: string;
  message: string;
  author: string;
  timestamp: number;
  fileChanges: string[];
}

export class RepositoryService {
  private suiClient: SuiClient;
  private walrusService: WalrusService;
  private packageId: string;

  constructor(packageId?: string) {
    const configManager = ConfigManager.getInstance();
    const appConfig = configManager.getConfig();

    this.suiClient = new SuiClient({
      url: configManager.getSuiRpcUrl(),
    });
    this.walrusService = new WalrusService();
    this.packageId = packageId || appConfig.packageId;
  }

  /**
   * Check if a path is a directory
   */
  isDirectory(filePath: string): boolean {
    return this.walrusService.isDirectory(filePath);
  }

  /**
   * Create a new repository
   */
  async createRepository(
    name: string,
    description: string,
    signer: any
  ): Promise<string> {
    const tx = new Transaction();

    tx.moveCall({
      target: `${this.packageId}::repository::create_repo`,
      arguments: [
        tx.pure.string(name),
        tx.pure.string(description),
      ],
    });

    const result = await this.suiClient.signAndExecuteTransaction({
      transaction: tx,
      signer,
      options: {
        showObjectChanges: true,
        showEffects: true,
      },
    });

    console.log('Repository created:', result.digest);

    // Get repository ID from created objects
    if (result.objectChanges) {
      const createdObject = result.objectChanges.find(
        (change: any) => change.type === 'created' && change.objectType.includes('::repository::Repository')
      );

      if (createdObject && 'objectId' in createdObject) {
        return createdObject.objectId;
      }
    }

    // Fallback: try to get from effects
    if (result.effects?.created && result.effects.created.length > 0) {
      const created = result.effects.created.find(
        (obj: any) => obj.reference?.objectId
      );
      if (created?.reference?.objectId) {
        return created.reference.objectId;
      }
    }

    throw new Error('Failed to get repository ID from transaction result');
  }

  /**
   * Upload file to repository
   */
  async uploadFile(
    repositoryId: string,
    filePath: string,
    signer: any,
    userId?: string
  ): Promise<void> {
    // Validate inputs
    if (!repositoryId || repositoryId === '0x0') {
      throw new Error('Invalid repository ID');
    }

    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    if (!existsSync(filePath)) {
      throw new Error(`File does not exist: ${filePath}`);
    }

    // First upload to Walrus
    const blobId = await this.walrusService.uploadFile(filePath, userId);
    const filename = filePath.split('/').pop() || 'file';
    const fileSize = this.walrusService.getFileSize(filePath);

    // Validate filename
    if (filename.length === 0 || filename.length > 255) {
      throw new Error('Filename must be between 1 and 255 characters');
    }

    // Then store reference in Sui
    const tx = new Transaction();

    tx.moveCall({
      target: `${this.packageId}::repository::upload_file_entry`,
      arguments: [
        tx.object(repositoryId),
        tx.pure.string(filename),
        tx.pure.string(blobId),
        tx.pure.u64(fileSize),
      ],
    });

    const result = await this.suiClient.signAndExecuteTransaction({
      transaction: tx,
      signer,
    });

    console.log('File uploaded to repository:', result.digest);
  }

  /**
   * Upload folder to repository
   */
  async uploadFolder(
    repositoryId: string,
    folderPath: string,
    signer: any,
    userId?: string
  ): Promise<void> {
    // Validate inputs
    if (!repositoryId || repositoryId === '0x0') {
      throw new Error('Invalid repository ID');
    }

    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    if (!existsSync(folderPath)) {
      throw new Error(`Folder does not exist: ${folderPath}`);
    }

    // First upload all files in folder to Walrus
    const uploadedFiles = await this.walrusService.uploadFolder(folderPath, userId);

    console.log(`\nRegistering ${uploadedFiles.length} files in repository...`);

    // Then store references in Sui for each file
    for (let i = 0; i < uploadedFiles.length; i++) {
      const file = uploadedFiles[i];

      // Validate filename
      if (file.filename.length === 0 || file.filename.length > 255) {
        console.warn(`⚠️  Skipping ${file.filename} - filename length must be between 1 and 255 characters`);
        continue;
      }

      try {
        const tx = new Transaction();

        tx.moveCall({
          target: `${this.packageId}::repository::upload_file_entry`,
          arguments: [
            tx.object(repositoryId),
            tx.pure.string(file.filename),
            tx.pure.string(file.blobId),
            tx.pure.u64(file.size),
          ],
        });

        const result = await this.suiClient.signAndExecuteTransaction({
          transaction: tx,
          signer,
        });

        console.log(`✅ ${file.filename} registered (digest: ${result.digest})`);
      } catch (error) {
        console.error(`❌ Failed to register ${file.filename}:`, error);
      }
    }

    console.log(`\n✅ Folder upload complete! ${uploadedFiles.length} files uploaded and registered.`);
  }

  /**
   * Download file from repository
   */
  async downloadFile(
    repositoryId: string,
    filename: string,
    outputPath: string
  ): Promise<void> {
    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    // Get repository data
    const repo = await this.getRepository(repositoryId);

    // Find file
    const file = repo.files.find(f => f.filename === filename);
    if (!file) {
      throw new Error(`File ${filename} not found in repository`);
    }

    // Download from Walrus
    await this.walrusService.downloadFile(file.blobId, outputPath);
  }

  /**
   * Get repository data
   */
  async getRepository(repositoryId: string): Promise<RepositoryData> {
    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    const object = await this.suiClient.getObject({
      id: repositoryId,
      options: {
        showContent: true,
        showOwner: true,
      },
    });

    if (!object.data?.content) {
      throw new Error('Repository not found');
    }

    const content = object.data.content as any;
    const fields = content.fields;

    // Parse files from FileUploaded events instead of table contents
    // (Sui tables don't return contents in object data, only ID and size)
    let files: FileData[] = [];
    try {
      const events = await this.suiClient.queryEvents({
        query: {
          MoveEventType: `${this.packageId}::repository::FileUploaded`,
        },
      });

      // Filter events for this repository
      files = events.data
        .filter((event: any) => {
          // Compare repository IDs - handle both string and object formats
          const eventRepoId = event.parsedJson?.repository_id;
          if (!eventRepoId) return false;

          // Normalize for comparison (handle ID objects)
          const eventId = typeof eventRepoId === 'string' ? eventRepoId : eventRepoId.id;
          return eventId === repositoryId.replace('0x', '').toLowerCase().padStart(64, '0') ||
                 eventId === repositoryId.toLowerCase();
        })
        .map((event: any) => {
          const eventData = event.parsedJson as any;
          return {
            id: eventData.filename,
            filename: eventData.filename,
            blobId: eventData.blob_id,
            size: 0, // Size not available from event, would be eventData.size if accessible
            uploadedAt: Number(event.timestampMs) || 0,
            uploader: eventData.uploader,
          };
        });
    } catch (error) {
      console.warn('Error fetching files from events:', error);
    }

    return {
      id: repositoryId,
      owner: fields.owner,
      name: fields.name,
      description: fields.description,
      collaborators: Array.from(fields.collaborators.fields.contents || []).map((c: any) => c[0]),
      files: files,
      commits: fields.commits.map((c: any, index: number) => ({
        id: `commit_${index}`, // Commit struct doesn't have id, use index
        message: c.fields.message,
        author: c.fields.author,
        timestamp: Number(c.fields.timestamp),
        fileChanges: c.fields.file_changes,
      })),
      createdAt: Number(fields.created_at),
    };
  }

  /**
   * List user's repositories
   */
  async getUserRepositories(userAddress: string): Promise<RepositoryData[]> {
    // Query events to find repositories owned by user
    const events = await this.suiClient.queryEvents({
      query: {
        MoveEventType: `${this.packageId}::repository::RepositoryCreated`,
      },
    });

    const repositories: RepositoryData[] = [];
    for (const event of events.data) {
      const eventData = event.parsedJson as any;
      // Filter by sender (owner) in code since queryEvents doesn't support multiple filters
      if (eventData.owner !== userAddress) {
        continue;
      }
      try {
        const repo = await this.getRepository(eventData.repository_id);
        repositories.push(repo);
      } catch (error) {
        // Repository might be deleted or inaccessible
        console.warn(`Could not load repository ${eventData.repository_id}:`, error);
      }
    }

    return repositories;
  }

  /**
   * Create a commit
   */
  async createCommit(
    repositoryId: string,
    message: string,
    fileChanges: string[],
    signer: any
  ): Promise<void> {
    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    const tx = new Transaction();

    tx.moveCall({
      target: `${this.packageId}::repository::create_commit_entry`,
      arguments: [
        tx.object(repositoryId),
        tx.pure.string(message),
        tx.pure.vector('string', fileChanges),
      ],
    });

    const result = await this.suiClient.signAndExecuteTransaction({
      transaction: tx,
      signer,
    });

    console.log('Commit created:', result.digest);
  }

  /**
   * Set repository as private
   */
  async setPrivate(
    repositoryId: string,
    isPrivate: boolean,
    signer: any
  ): Promise<void> {
    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    const tx = new Transaction();

    tx.moveCall({
      target: `${this.packageId}::repository::set_private_entry`,
      arguments: [
        tx.object(repositoryId),
        tx.pure.bool(isPrivate),
      ],
    });

    const result = await this.suiClient.signAndExecuteTransaction({
      transaction: tx,
      signer,
    });

    console.log(`Repository ${isPrivate ? 'set to private' : 'set to public'}: ${result.digest}`);
  }

  /**
   * Grant access to a user for private repository
   */
  async grantAccess(
    repositoryId: string,
    userAddress: string,
    signer: any
  ): Promise<void> {
    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    const tx = new Transaction();

    tx.moveCall({
      target: `${this.packageId}::repository::grant_access_entry`,
      arguments: [
        tx.object(repositoryId),
        tx.pure.address(userAddress),
      ],
    });

    const result = await this.suiClient.signAndExecuteTransaction({
      transaction: tx,
      signer,
    });

    console.log(`Access granted to ${userAddress}: ${result.digest}`);
  }

  /**
   * Revoke access from a user for private repository
   */
  async revokeAccess(
    repositoryId: string,
    userAddress: string,
    signer: any
  ): Promise<void> {
    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    const tx = new Transaction();

    tx.moveCall({
      target: `${this.packageId}::repository::revoke_access_entry`,
      arguments: [
        tx.object(repositoryId),
        tx.pure.address(userAddress),
      ],
    });

    const result = await this.suiClient.signAndExecuteTransaction({
      transaction: tx,
      signer,
    });

    console.log(`Access revoked from ${userAddress}: ${result.digest}`);
  }

  /**
   * Create a branch
   */
  async createBranch(
    repositoryId: string,
    branchName: string,
    latestCommit: string,
    signer: any
  ): Promise<void> {
    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    const tx = new Transaction();

    tx.moveCall({
      target: `${this.packageId}::repository::create_branch_entry`,
      arguments: [
        tx.object(repositoryId),
        tx.pure.string(branchName),
        tx.pure.string(latestCommit),
      ],
    });

    const result = await this.suiClient.signAndExecuteTransaction({
      transaction: tx,
      signer,
    });

    console.log(`Branch '${branchName}' created: ${result.digest}`);
  }

  /**
   * Delete a branch
   */
  async deleteBranch(
    repositoryId: string,
    branchName: string,
    signer: any
  ): Promise<void> {
    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    const tx = new Transaction();

    tx.moveCall({
      target: `${this.packageId}::repository::delete_branch_entry`,
      arguments: [
        tx.object(repositoryId),
        tx.pure.string(branchName),
      ],
    });

    const result = await this.suiClient.signAndExecuteTransaction({
      transaction: tx,
      signer,
    });

    console.log(`Branch '${branchName}' deleted: ${result.digest}`);
  }

  /**
   * Create a pull request
   */
  async createPullRequest(
    repositoryId: string,
    title: string,
    description: string,
    sourceBranch: string,
    targetBranch: string,
    signer: any
  ): Promise<void> {
    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    const tx = new Transaction();

    tx.moveCall({
      target: `${this.packageId}::repository::create_pull_request_entry`,
      arguments: [
        tx.object(repositoryId),
        tx.pure.string(title),
        tx.pure.string(description),
        tx.pure.string(sourceBranch),
        tx.pure.string(targetBranch),
      ],
    });

    const result = await this.suiClient.signAndExecuteTransaction({
      transaction: tx,
      signer,
    });

    console.log(`Pull request created: ${result.digest}`);
  }

  /**
   * Merge a pull request
   */
  async mergePullRequest(
    repositoryId: string,
    prId: number,
    signer: any
  ): Promise<void> {
    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    const tx = new Transaction();

    tx.moveCall({
      target: `${this.packageId}::repository::merge_pull_request_entry`,
      arguments: [
        tx.object(repositoryId),
        tx.pure.u64(prId),
      ],
    });

    const result = await this.suiClient.signAndExecuteTransaction({
      transaction: tx,
      signer,
    });

    console.log(`Pull request #${prId} merged: ${result.digest}`);
  }

  /**
   * Close a pull request
   */
  async closePullRequest(
    repositoryId: string,
    prId: number,
    signer: any
  ): Promise<void> {
    // Validate Sui object ID format
    if (!repositoryId.startsWith('0x') || repositoryId.length !== 66) {
      throw new Error(`Invalid Sui object ID format. Expected 0x followed by 64 hex characters, got: ${repositoryId}`);
    }

    const tx = new Transaction();

    tx.moveCall({
      target: `${this.packageId}::repository::close_pull_request_entry`,
      arguments: [
        tx.object(repositoryId),
        tx.pure.u64(prId),
      ],
    });

    const result = await this.suiClient.signAndExecuteTransaction({
      transaction: tx,
      signer,
    });

    console.log(`Pull request #${prId} closed: ${result.digest}`);
  }
}