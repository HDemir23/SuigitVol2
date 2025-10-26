#!/usr/bin/env node

import { Command } from "commander";
import inquirer from "inquirer";
import chalk from "chalk";
import { RepositoryService } from "./repository.js";
import { FileChangeTracker } from "./fileChangeTracker.js";
import { SuiClient } from "@mysten/sui/client";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { config, ConfigManager } from "./config.js";
import { existsSync, readdirSync } from "fs";
import { join } from "path";

// Simple in-memory cache for performance
class SimpleCache {
  private cache = new Map<string, any>();
  private ttl = 5 * 60 * 1000; // 5 minutes

  set(key: string, value: any): void {
    this.cache.set(key, {
      value,
      timestamp: Date.now(),
    });
  }

  get(key: string): any | null {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() - item.timestamp > this.ttl) {
      this.cache.delete(key);
      return null;
    }

    return item.value;
  }

  clear(): void {
    this.cache.clear();
  }
}

const cache = new SimpleCache();

class SuiGitCLI {
  private repoService: RepositoryService;
  private suiClient: SuiClient;
  private keypair: Ed25519Keypair;
  private packageId: string;

  constructor() {
    const configManager = ConfigManager.getInstance();
    const appConfig = configManager.getConfig();

    // Validate configuration
    const validation = configManager.validateConfig();
    if (!validation.valid) {
      console.error(chalk.red("Configuration errors:"));
      validation.errors.forEach((error) =>
        console.error(chalk.red(`  - ${error}`))
      );
      process.exit(1);
    }

    this.packageId = appConfig.packageId;

    this.suiClient = new SuiClient({
      url: configManager.getSuiRpcUrl(),
    });

    // Use configured private key or generate temporary keypair for demo
    if (appConfig.privateKey) {
      this.keypair = Ed25519Keypair.fromSecretKey(appConfig.privateKey);
    } else {
      console.warn(
        chalk.yellow(
          "No private key configured. Using temporary keypair for demo."
        )
      );
      this.keypair = Ed25519Keypair.generate();
    }

    this.repoService = new RepositoryService(this.packageId);
  }

  async init() {
    // Display ASCII art logo
    console.log();
    console.log(
      chalk.cyan("╔════════════════════════════════════════════════════════╗")
    );
    console.log(
      chalk.cyan("║                                                        ║")
    );
    console.log(
      chalk.cyan("║   ███████╗██╗   ██╗██╗ ██████╗ ██╗████████╗            ║")
    );
    console.log(
      chalk.cyan("║   ██╔════╝██║   ██║██║██╔════╝ ██║╚══██╔══╝            ║")
    );
    console.log(
      chalk.cyan("║   ███████╗██║   ██║██║██║  ███╗██║   ██║               ║")
    );
    console.log(
      chalk.cyan("║   ╚════██║██║   ██║██║██║   ██║██║   ██║               ║")
    );
    console.log(
      chalk.cyan("║   ███████║╚██████╔╝██║╚██████╔╝██║   ██║               ║")
    );
    console.log(
      chalk.cyan("║   ╚══════╝ ╚═════╝ ╚═╝ ╚═════╝ ╚═╝   ╚═╝               ║")
    );
    console.log(
      chalk.cyan("║                                                        ║")
    );
    console.log(
      chalk.cyan("║        Decentralized GitHub on Sui Blockchain          ║")
    );
    console.log(
      chalk.cyan("║                                                        ║")
    );
    console.log(
      chalk.cyan("║   🌿 Repositories • 🔐 Privacy • 🚀 Decentralized       ║")
    );
    console.log(
      chalk.cyan("║                                                        ║")
    );
    console.log(
      chalk.cyan("╚════════════════════════════════════════════════════════╝")
    );
    console.log();

    console.log(chalk.gray("Package ID:", this.packageId));
    console.log(
      chalk.gray("Wallet Address:", this.keypair.getPublicKey().toSuiAddress())
    );
    console.log();
  }

  async showMainMenu() {
    const { action } = await inquirer.prompt([
      {
        type: "list",
        name: "action",
        message: "What would you like to do?",
        choices: [
          new inquirer.Separator("📁 Repository Management"),
          { name: "Create a new repository", value: "create-repo" },
          { name: "List your repositories", value: "list" },
          { name: "Browse repositories", value: "browse" },
          { name: "Show repository details", value: "show-details" },
          new inquirer.Separator("📤 File Management"),
          { name: "Upload files", value: "upload" },
          { name: "Download files", value: "download" },
          new inquirer.Separator("📝 Commits & Tracking"),
          { name: "Create commit", value: "commit" },
          {
            name: "Create commit (auto-detect changes)",
            value: "commit-incremental",
          },
          new inquirer.Separator("🌿 Branch Management"),
          { name: "Create branch", value: "create-branch" },
          { name: "Delete branch", value: "delete-branch" },
          new inquirer.Separator("🔀 Pull Requests"),
          { name: "Create pull request", value: "create-pr" },
          { name: "Merge pull request", value: "merge-pr" },
          { name: "Close pull request", value: "close-pr" },
          new inquirer.Separator("🔐 Privacy & Access"),
          { name: "Make repository public", value: "set-public" },
          { name: "Make repository private", value: "set-private" },
          { name: "Grant access to private repo", value: "grant-access" },
          { name: "Revoke access from private repo", value: "revoke-access" },
          new inquirer.Separator(),
          { name: "Exit", value: "exit" },
        ] as any,
        pageSize: 20,
      },
    ] as any);

    if (action === "exit") {
      console.log(chalk.cyan("\n👋 Thank you for using SuiGit!"));
      process.exit(0);
    }

    // Command to method mapping
    const actionMap: { [key: string]: string } = {
      "create-repo": "createRepository",
      list: "listRepositories",
      browse: "browseRepositories",
      "show-details": "showRepository",
      upload: "uploadFile",
      download: "downloadFile",
      commit: "createCommit",
      "commit-incremental": "commitWithTracking",
      "create-branch": "createBranch",
      "delete-branch": "deleteBranch",
      "create-pr": "createPullRequest",
      "merge-pr": "mergePullRequest",
      "close-pr": "closePullRequest",
      "set-public": "setPublic",
      "set-private": "setPrivate",
      "grant-access": "grantAccess",
      "revoke-access": "revokeAccess",
    };

    const methodName = actionMap[action];

    if (methodName && this[methodName as keyof SuiGitCLI]) {
      await (this[methodName as keyof SuiGitCLI] as any)();
    } else {
      console.error(chalk.red(`❌ Unknown action: ${action}`));
    }

    // Ask if user wants to continue
    const { continueUsing } = await inquirer.prompt([
      {
        type: "confirm",
        name: "continueUsing",
        message: "Would you like to do something else?",
        default: true,
      },
    ] as any);

    if (continueUsing) {
      await this.showMainMenu();
    } else {
      console.log(chalk.cyan("\n👋 Thank you for using SuiGit!"));
    }
  }

  async createRepository() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "name",
        message: "Repository name:",
        validate: (input: string) => input.length > 0 || "Name is required",
      },
      {
        type: "input",
        name: "description",
        message: "Description:",
        default: "",
      },
    ] as any);

    try {
      console.log(chalk.yellow("Creating repository..."));
      const repoId = await this.repoService.createRepository(
        answers.name,
        answers.description,
        this.keypair
      );

      console.log(chalk.green("✅ Repository created successfully!"));
      console.log(chalk.gray("Repository ID:", repoId));
      console.log(
        chalk.gray(
          "\nNote: Repositories are PRIVATE by default. Use 'set-public' to make them public."
        )
      );
      console.log(
        chalk.gray(
          "It may take a few seconds for the repository to be indexed on the blockchain."
        )
      );
    } catch (error) {
      console.error(chalk.red("❌ Failed to create repository:"), error);
    }
  }

  async uploadFile() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID (0x followed by 64 hex characters)";
          }
          return true;
        },
      },
      {
        type: "input",
        name: "filePath",
        message: "File or folder path to upload:",
        validate: (input: string) => {
          return existsSync(input) || "File or folder does not exist";
        },
      },
    ] as any);

    try {
      const userId = this.keypair.getPublicKey().toSuiAddress();
      const isFolder = this.repoService.isDirectory(answers.filePath);

      if (isFolder) {
        console.log(chalk.yellow("Uploading folder..."));
        await this.repoService.uploadFolder(
          answers.repoId,
          answers.filePath,
          this.keypair,
          userId
        );
      } else {
        console.log(chalk.yellow("Uploading file..."));
        await this.repoService.uploadFile(
          answers.repoId,
          answers.filePath,
          this.keypair,
          userId
        );
        console.log(chalk.green("✅ File uploaded successfully!"));
      }

      // Clear cache for this repository
      cache.set(`repo_${answers.repoId}`, null);
    } catch (error: any) {
      console.error(chalk.red("❌ Failed to upload:"), error.message);
    }
  }

  async downloadFile() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID (0x followed by 64 hex characters)";
          }
          return true;
        },
      },
      {
        type: "input",
        name: "filename",
        message: "Filename to download:",
        validate: (input) => input.length > 0 || "Filename is required",
      },
      {
        type: "input",
        name: "outputPath",
        message: "Output path:",
        default: (answers: any) => `./${answers.filename}`,
      },
    ] as any);

    try {
      console.log(chalk.yellow("Downloading file..."));
      await this.repoService.downloadFile(
        answers.repoId,
        answers.filename,
        answers.outputPath
      );

      console.log(chalk.green("✅ File downloaded successfully!"));
    } catch (error) {
      console.error(chalk.red("❌ Failed to download file:"), error);
    }
  }

  async listRepositories() {
    try {
      const userAddress = this.keypair.getPublicKey().toSuiAddress();
      console.log(chalk.yellow("Fetching repositories..."));

      const repos = await this.repoService.getUserRepositories(userAddress);

      if (repos.length === 0) {
        console.log(chalk.gray("No repositories found."));
        return;
      }

      console.log(chalk.blue("\n📁 Your Repositories:"));
      repos.forEach((repo, index) => {
        console.log(`${index + 1}. ${chalk.bold(repo.name)} (${repo.id})`);
        console.log(`   ${repo.description || "No description"}`);
        console.log(
          `   Files: ${repo.files.length}, Commits: ${repo.commits.length}`
        );
        console.log();
      });
    } catch (error) {
      console.error(chalk.red("❌ Failed to list repositories:"), error);
    }
  }

  async showRepository() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID (0x followed by 64 hex characters)";
          }
          return true;
        },
      },
    ] as any);

    try {
      console.log(chalk.yellow("Fetching repository..."));

      // Check cache first
      let repo = cache.get(`repo_${answers.repoId}`);
      if (!repo) {
        repo = await this.repoService.getRepository(answers.repoId);
        cache.set(`repo_${answers.repoId}`, repo);
      }

      console.log(chalk.blue(`\n📁 ${repo.name}`));
      console.log(chalk.gray(`ID: ${repo.id}`));
      console.log(chalk.gray(`Owner: ${repo.owner}`));
      console.log(chalk.gray(`Description: ${repo.description}`));
      console.log(
        chalk.gray(`Created: ${new Date(repo.createdAt).toLocaleString()}`)
      );

      console.log(chalk.blue("\n📄 Files:"));
      if (repo.files.length === 0) {
        console.log(chalk.gray("No files uploaded yet."));
      } else {
        repo.files.forEach((file: any, index: number) => {
          console.log(
            `${index + 1}. ${file.filename} (${(file.size / 1024).toFixed(
              2
            )} KB)`
          );
          console.log(`   Blob ID: ${file.blobId}`);
          console.log(
            `   Uploaded: ${new Date(file.uploadedAt).toLocaleString()}`
          );
        });
      }

      console.log(chalk.blue("\n📝 Commits:"));
      if (repo.commits.length === 0) {
        console.log(chalk.gray("No commits yet."));
      } else {
        repo.commits.slice(-5).forEach((commit: any, index: number) => {
          console.log(`${repo.commits.length - index}. ${commit.message}`);
          console.log(`   Author: ${commit.author}`);
          console.log(
            `   Date: ${new Date(commit.timestamp).toLocaleString()}`
          );
          console.log(`   Files: ${commit.fileChanges.join(", ")}`);
          console.log();
        });
      }
    } catch (error) {
      console.error(chalk.red("❌ Failed to show repository:"), error);
    }
  }

  async createCommit() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID (0x followed by 64 hex characters)";
          }
          return true;
        },
      },
      {
        type: "input",
        name: "message",
        message: "Commit message:",
        validate: (input) => input.length > 0 || "Commit message is required",
      },
      {
        type: "input",
        name: "files",
        message: "Files changed (comma-separated):",
        validate: (input) =>
          input.length > 0 || "At least one file is required",
      },
    ] as any);

    try {
      const fileChanges = answers.files.split(",").map((f: string) => f.trim());
      console.log(chalk.yellow("Creating commit..."));

      await this.repoService.createCommit(
        answers.repoId,
        answers.message,
        fileChanges,
        this.keypair
      );

      console.log(chalk.green("✅ Commit created successfully!"));

      // Clear cache for this repository
      cache.set(`repo_${answers.repoId}`, null);
    } catch (error) {
      console.error(chalk.red("❌ Failed to create commit:"), error);
    }
  }

  async commitWithTracking() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID (0x followed by 64 hex characters)";
          }
          return true;
        },
      },
      {
        type: "input",
        name: "folderPath",
        message: "Folder path to commit:",
        validate: (input: string) => {
          return existsSync(input) && this.repoService.isDirectory(input)
            ? true
            : "Folder does not exist";
        },
      },
      {
        type: "input",
        name: "message",
        message: "Commit message:",
        validate: (input: string) =>
          input.length > 0 || "Commit message is required",
      },
    ] as any);

    try {
      console.log(chalk.yellow("Analyzing changes..."));

      const tracker = new FileChangeTracker(answers.folderPath);
      const allFiles = this.getAllFilesInFolder(answers.folderPath);
      const diff = tracker.calculateDiff(allFiles);

      // Show diff
      tracker.displayDiff(diff);

      // Ask for confirmation
      const { proceed } = await inquirer.prompt([
        {
          type: "confirm",
          name: "proceed",
          message: "Proceed with commit?",
          default: false,
        },
      ] as any);

      if (!proceed) {
        console.log("Commit cancelled");
        return;
      }

      // Upload only changed files
      const filesToUpload = [...diff.added, ...diff.modified];

      if (filesToUpload.length === 0) {
        console.log(chalk.yellow("No changes to commit"));
        return;
      }

      console.log(
        chalk.yellow(`Uploading ${filesToUpload.length} changed files...`)
      );
      const userId = this.keypair.getPublicKey().toSuiAddress();

      // Upload changed files
      await this.repoService.uploadFolder(
        answers.repoId,
        answers.folderPath,
        this.keypair,
        userId
      );

      // Create commit with all file changes
      const allChanges = [...diff.added, ...diff.modified, ...diff.deleted];
      await this.repoService.createCommit(
        answers.repoId,
        answers.message,
        allChanges,
        this.keypair
      );

      // Save new state
      tracker.saveState(allFiles, answers.message);

      console.log(chalk.green("✅ Commit completed successfully!"));
      cache.set(`repo_${answers.repoId}`, null);
    } catch (error: any) {
      console.error(chalk.red("❌ Failed to commit:"), error.message);
    }
  }

  async setPrivate() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID";
          }
          return true;
        },
      },
      {
        type: "confirm",
        name: "isPrivate",
        message: "Make repository private?",
        default: true,
      },
    ] as any);

    try {
      console.log(
        chalk.yellow(
          `Setting repository ${answers.isPrivate ? "private" : "public"}...`
        )
      );
      await this.repoService.setPrivate(
        answers.repoId,
        answers.isPrivate,
        this.keypair
      );
      console.log(chalk.green("✅ Repository privacy setting updated!"));
      cache.set(`repo_${answers.repoId}`, null);
    } catch (error: any) {
      console.error(chalk.red("❌ Failed to update privacy:"), error.message);
    }
  }

  async grantAccess() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID";
          }
          return true;
        },
      },
      {
        type: "input",
        name: "userAddress",
        message: "User address to grant access:",
        validate: (input: string) => {
          return input.length > 0 ? true : "User address is required";
        },
      },
    ] as any);

    try {
      console.log(chalk.yellow("Granting access..."));
      await this.repoService.grantAccess(
        answers.repoId,
        answers.userAddress,
        this.keypair
      );
      console.log(chalk.green(`✅ Access granted to ${answers.userAddress}`));
      cache.set(`repo_${answers.repoId}`, null);
    } catch (error: any) {
      console.error(chalk.red("❌ Failed to grant access:"), error.message);
    }
  }

  async revokeAccess() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID";
          }
          return true;
        },
      },
      {
        type: "input",
        name: "userAddress",
        message: "User address to revoke access from:",
        validate: (input: string) => {
          return input.length > 0 ? true : "User address is required";
        },
      },
    ] as any);

    try {
      console.log(chalk.yellow("Revoking access..."));
      await this.repoService.revokeAccess(
        answers.repoId,
        answers.userAddress,
        this.keypair
      );
      console.log(chalk.green(`✅ Access revoked from ${answers.userAddress}`));
      cache.set(`repo_${answers.repoId}`, null);
    } catch (error: any) {
      console.error(chalk.red("❌ Failed to revoke access:"), error.message);
    }
  }

  async createBranch() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID";
          }
          return true;
        },
      },
      {
        type: "input",
        name: "branchName",
        message: "Branch name:",
        validate: (input: string) =>
          input.length > 0 || "Branch name is required",
      },
      {
        type: "input",
        name: "latestCommit",
        message: "Latest commit hash/ID:",
        validate: (input: string) =>
          input.length > 0 || "Commit ID is required",
      },
    ] as any);

    try {
      console.log(chalk.yellow("Creating branch..."));
      await this.repoService.createBranch(
        answers.repoId,
        answers.branchName,
        answers.latestCommit,
        this.keypair
      );
      console.log(
        chalk.green(`✅ Branch '${answers.branchName}' created successfully!`)
      );
      cache.set(`repo_${answers.repoId}`, null);
    } catch (error: any) {
      console.error(chalk.red("❌ Failed to create branch:"), error.message);
    }
  }

  async deleteBranch() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID";
          }
          return true;
        },
      },
      {
        type: "input",
        name: "branchName",
        message: "Branch name to delete:",
        validate: (input: string) =>
          input.length > 0 || "Branch name is required",
      },
    ] as any);

    try {
      console.log(chalk.yellow("Deleting branch..."));
      await this.repoService.deleteBranch(
        answers.repoId,
        answers.branchName,
        this.keypair
      );
      console.log(
        chalk.green(`✅ Branch '${answers.branchName}' deleted successfully!`)
      );
      cache.set(`repo_${answers.repoId}`, null);
    } catch (error: any) {
      console.error(chalk.red("❌ Failed to delete branch:"), error.message);
    }
  }

  async createPullRequest() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID";
          }
          return true;
        },
      },
      {
        type: "input",
        name: "title",
        message: "Pull request title:",
        validate: (input: string) => input.length > 0 || "Title is required",
      },
      {
        type: "input",
        name: "description",
        message: "Pull request description:",
        default: "",
      },
      {
        type: "input",
        name: "sourceBranch",
        message: "Source branch:",
        validate: (input: string) =>
          input.length > 0 || "Source branch is required",
      },
      {
        type: "input",
        name: "targetBranch",
        message: "Target branch:",
        validate: (input: string) =>
          input.length > 0 || "Target branch is required",
      },
    ] as any);

    try {
      console.log(chalk.yellow("Creating pull request..."));
      await this.repoService.createPullRequest(
        answers.repoId,
        answers.title,
        answers.description,
        answers.sourceBranch,
        answers.targetBranch,
        this.keypair
      );
      console.log(chalk.green("✅ Pull request created successfully!"));
      cache.set(`repo_${answers.repoId}`, null);
    } catch (error: any) {
      console.error(
        chalk.red("❌ Failed to create pull request:"),
        error.message
      );
    }
  }

  async mergePullRequest() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID";
          }
          return true;
        },
      },
      {
        type: "input",
        name: "prId",
        message: "Pull request ID:",
        validate: (input: string) => {
          const id = parseInt(input);
          return !isNaN(id) && id >= 0
            ? true
            : "Pull request ID must be a non-negative number";
        },
      },
    ] as any);

    try {
      console.log(chalk.yellow("Merging pull request..."));
      await this.repoService.mergePullRequest(
        answers.repoId,
        parseInt(answers.prId),
        this.keypair
      );
      console.log(
        chalk.green(`✅ Pull request #${answers.prId} merged successfully!`)
      );
      cache.set(`repo_${answers.repoId}`, null);
    } catch (error: any) {
      console.error(
        chalk.red("❌ Failed to merge pull request:"),
        error.message
      );
    }
  }

  async closePullRequest() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID";
          }
          return true;
        },
      },
      {
        type: "input",
        name: "prId",
        message: "Pull request ID:",
        validate: (input: string) => {
          const id = parseInt(input);
          return !isNaN(id) && id >= 0
            ? true
            : "Pull request ID must be a non-negative number";
        },
      },
    ] as any);

    try {
      console.log(chalk.yellow("Closing pull request..."));
      await this.repoService.closePullRequest(
        answers.repoId,
        parseInt(answers.prId),
        this.keypair
      );
      console.log(
        chalk.green(`✅ Pull request #${answers.prId} closed successfully!`)
      );
      cache.set(`repo_${answers.repoId}`, null);
    } catch (error: any) {
      console.error(
        chalk.red("❌ Failed to close pull request:"),
        error.message
      );
    }
  }

  async setPublic() {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "repoId",
        message: "Repository ID:",
        validate: (input: string) => {
          if (input.length === 0) {
            return "Repository ID is required";
          }
          if (!input.startsWith("0x") || input.length !== 66) {
            return "Repository ID must be a valid Sui object ID";
          }
          return true;
        },
      },
    ] as any);

    try {
      console.log(chalk.yellow("Setting repository to public..."));
      await this.repoService.setPrivate(answers.repoId, false, this.keypair);
      console.log(chalk.green("✅ Repository is now public!"));
      cache.set(`repo_${answers.repoId}`, null);
    } catch (error: any) {
      console.error(
        chalk.red("❌ Failed to set repository as public:"),
        error.message
      );
    }
  }

  private getAllFilesInFolder(folderPath: string): string[] {
    const files: string[] = [];
    const entries = readdirSync(folderPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = join(folderPath, entry.name);
      if (entry.isDirectory()) {
        files.push(...this.getAllFilesInFolder(fullPath));
      } else {
        files.push(fullPath);
      }
    }

    return files;
  }

  async browseRepositories() {
    try {
      console.log(chalk.yellow("Fetching your repositories..."));
      const userAddress = this.keypair.getPublicKey().toSuiAddress();
      const repos = await this.repoService.getUserRepositories(userAddress);

      if (repos.length === 0) {
        console.log(chalk.gray("No repositories found."));
        return;
      }

      // Create choices for repository selection
      const repoChoices = repos.map((repo) => ({
        name: `${repo.name} (${repo.files.length} files)`,
        value: {
          id: repo.id,
          name: repo.name,
          description: repo.description,
          files: repo.files,
        },
      }));

      const { selectedRepo } = await inquirer.prompt([
        {
          type: "list",
          name: "selectedRepo",
          message: "Select a repository to browse:",
          choices: repoChoices,
          pageSize: 10,
        },
      ] as any);

      // Display files in selected repository
      console.log(chalk.blue(`\n📁 ${selectedRepo.name}`));
      console.log(
        chalk.gray(
          `Description: ${selectedRepo.description || "No description"}`
        )
      );

      if (selectedRepo.files.length === 0) {
        console.log(chalk.gray("\nNo files in this repository."));
        return;
      }

      console.log(chalk.blue("\n📄 Files:"));
      selectedRepo.files.forEach((file: any, index: number) => {
        console.log(`${index + 1}. ${chalk.bold(file.filename)}`);
        console.log(
          `   📅 Uploaded: ${new Date(file.uploadedAt).toLocaleString()}`
        );
        console.log(
          `   📦 Size: ${
            file.size > 0 ? (file.size / 1024).toFixed(2) + " KB" : "Unknown"
          }`
        );
        console.log(`   🔗 Blob ID: ${file.blobId}`);
        console.log();
      });

      // Ask if user wants to download a file
      const { downloadFile } = await inquirer.prompt([
        {
          type: "confirm",
          name: "downloadFile",
          message: "Would you like to download a file?",
          default: false,
        },
      ] as any);

      if (downloadFile) {
        const fileChoices = selectedRepo.files.map((file: any) => ({
          name: file.filename,
          value: file,
        }));

        const { selectedFile } = await inquirer.prompt([
          {
            type: "list",
            name: "selectedFile",
            message: "Select a file to download:",
            choices: fileChoices,
          },
        ] as any);

        const { outputPath } = await inquirer.prompt([
          {
            type: "input",
            name: "outputPath",
            message: "Output path:",
            default: `./${selectedFile.filename}`,
          },
        ] as any);

        console.log(chalk.yellow("Downloading file..."));
        await this.repoService.downloadFile(
          selectedRepo.id,
          selectedFile.filename,
          outputPath
        );
        console.log(chalk.green(`✅ File downloaded to ${outputPath}`));
      }
    } catch (error) {
      console.error(chalk.red("❌ Failed to browse repositories:"), error);
    }
  }

  setupCommands() {
    const program = new Command();

    program
      .name("suigit")
      .description("Decentralized GitHub on Sui blockchain")
      .version("1.0.0")
      .addHelpText(
        "beforeAll",
        `
╔════════════════════════════════════════════════════════╗
║                                                        ║
║   ███████╗██╗   ██╗██╗ ██████╗ ██╗████████╗          ║
║   ██╔════╝██║   ██║██║██╔════╝ ██║╚══██╔══╝          ║
║   ███████╗██║   ██║██║██║  ███╗██║   ██║             ║
║   ╚════██║██║   ██║██║██║   ██║██║   ██║             ║
║   ███████║╚██████╔╝██║╚██████╔╝██║   ██║             ║
║   ╚══════╝ ╚═════╝ ╚═╝ ╚═════╝ ╚═╝   ╚═╝             ║
║                                                        ║
║        Decentralized GitHub on Sui Blockchain         ║
║                                                        ║
║   🌿 Repositories • 🔐 Privacy • 🚀 Decentralized     ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
`
      );

    program
      .command("create-repo")
      .description("Create a new repository")
      .action(() => this.createRepository());

    program
      .command("upload")
      .description("Upload a file to repository")
      .action(() => this.uploadFile());

    program
      .command("download")
      .description("Download a file from repository")
      .action(() => this.downloadFile());

    program
      .command("list")
      .description("List your repositories")
      .action(() => this.listRepositories());

    program
      .command("browse")
      .description("Browse repositories and files interactively")
      .action(() => this.browseRepositories());

    program
      .command("show <repoId>")
      .description("Show repository details")
      .action((repoId) => {
        // Override the prompt for repoId
        (this as any).showRepository = async () => {
          try {
            console.log(chalk.yellow("Fetching repository..."));

            let repo = cache.get(`repo_${repoId}`);
            if (!repo) {
              repo = await this.repoService.getRepository(repoId);
              cache.set(`repo_${repoId}`, repo);
            }

            console.log(chalk.blue(`\n📁 ${repo.name}`));
            console.log(chalk.gray(`ID: ${repo.id}`));
            console.log(chalk.gray(`Owner: ${repo.owner}`));
            console.log(chalk.gray(`Description: ${repo.description}`));
            console.log(
              chalk.gray(
                `Created: ${new Date(repo.createdAt).toLocaleString()}`
              )
            );

            console.log(chalk.blue("\n📄 Files:"));
            if (repo.files.length === 0) {
              console.log(chalk.gray("No files uploaded yet."));
            } else {
              repo.files.forEach((file: any, index: number) => {
                console.log(
                  `${index + 1}. ${file.filename} (${(file.size / 1024).toFixed(
                    2
                  )} KB)`
                );
                console.log(`   Blob ID: ${file.blobId}`);
                console.log(
                  `   Uploaded: ${new Date(file.uploadedAt).toLocaleString()}`
                );
              });
            }

            console.log(chalk.blue("\n📝 Commits:"));
            if (repo.commits.length === 0) {
              console.log(chalk.gray("No commits yet."));
            } else {
              repo.commits.slice(-5).forEach((commit: any, index: number) => {
                console.log(
                  `${repo.commits.length - index}. ${commit.message}`
                );
                console.log(`   Author: ${commit.author}`);
                console.log(
                  `   Date: ${new Date(commit.timestamp).toLocaleString()}`
                );
                console.log(`   Files: ${commit.fileChanges.join(", ")}`);
                console.log();
              });
            }
          } catch (error) {
            console.error(chalk.red("❌ Failed to show repository:"), error);
          }
        };
        (this as any).showRepository();
      });

    program
      .command("commit")
      .description("Create a commit")
      .action(() => this.createCommit());

    program
      .command("commit-incremental")
      .description(
        "Create a commit with automatic change detection and incremental upload"
      )
      .action(() => this.commitWithTracking());

    program
      .command("set-private")
      .description("Set repository as private or public")
      .action(() => this.setPrivate());

    program
      .command("grant-access")
      .description("Grant access to a wallet for private repository")
      .action(() => this.grantAccess());

    program
      .command("revoke-access")
      .description("Revoke access from a wallet for private repository")
      .action(() => this.revokeAccess());

    program
      .command("create-branch")
      .description("Create a new branch in repository")
      .action(() => this.createBranch());

    program
      .command("delete-branch")
      .description("Delete a branch from repository")
      .action(() => this.deleteBranch());

    program
      .command("create-pr")
      .description("Create a pull request")
      .action(() => this.createPullRequest());

    program
      .command("merge-pr")
      .description("Merge a pull request")
      .action(() => this.mergePullRequest());

    program
      .command("close-pr")
      .description("Close a pull request")
      .action(() => this.closePullRequest());

    program
      .command("set-public")
      .description("Set repository as public")
      .action(() => this.setPublic());

    // Add command aliases
    program
      .command("ls")
      .description("Alias for 'list'")
      .action(() => this.listRepositories());

    program
      .command("push")
      .description("Alias for 'upload'")
      .action(() => this.uploadFile());

    program
      .command("get")
      .description("Alias for 'download'")
      .action(() => this.downloadFile());

    program
      .command("branches")
      .description(
        "Show repository branches (same as create-branch/delete-branch menu)"
      )
      .action(() => this.createBranch());

    program
      .command("prs")
      .description("Show pull requests menu (same as create-pr)")
      .action(() => this.createPullRequest());

    // Show menu when no command provided
    program.action(() => {
      // If no valid command, show menu
      if (process.argv.length === 2) {
        this.showMainMenu();
      } else {
        program.help();
      }
    });

    return program;
  }
}

// Main execution
async function main() {
  const cli = new SuiGitCLI();
  await cli.init();

  const program = cli.setupCommands();
  await program.parseAsync();
}

// For ES modules, we can directly call main() since this is a CLI script
main().catch(console.error);
