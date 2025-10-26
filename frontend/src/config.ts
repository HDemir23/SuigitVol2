import { getFullnodeUrl } from "@mysten/sui/client";
import * as dotenv from "dotenv";
import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { homedir } from "os";
import { fileURLToPath } from "url";
import * as yaml from "yaml";

// Load .env from multiple locations (priority order)
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const packageDir = join(__dirname, "..");

// Try to load .env from: current dir, package dir, home dir
const envPaths = [
  process.cwd() + "/.env", // Current working directory
  join(packageDir, ".env"), // Package directory
  join(homedir(), ".suigit", ".env"), // Home directory
];

for (const envPath of envPaths) {
  if (existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}

export interface Config {
  suiNetwork: "testnet" | "mainnet" | "devnet";
  packageId: string;
  walrusPublisher: string;
  privateKey?: string;
  maxFileSizeMB: number;
  uploadRateLimitPerHour: number;
}

export class ConfigManager {
  private static instance: ConfigManager;
  private config: Config;

  private constructor() {
    // Try to get private key from Sui CLI keystore, fall back to .env
    const privateKey =
      this.getPrivateKeyFromSuiCli() || process.env.PRIVATE_KEY;

    this.config = {
      suiNetwork:
        (process.env.SUI_NETWORK as "testnet" | "mainnet" | "devnet") ||
        "testnet",
      packageId:
        process.env.PACKAGE_ID ||
        "0xe80f0958f6d65cc000bf3de9f8baed710ae79da4b4bd98561ff497545f335424",
      walrusPublisher:
        process.env.WALRUS_PUBLISHER ||
        "https://publisher.walrus-testnet.walrus.space",
      privateKey: privateKey,
      maxFileSizeMB: parseInt(process.env.MAX_FILE_SIZE_MB || "10"),
      uploadRateLimitPerHour: parseInt(
        process.env.UPLOAD_RATE_LIMIT_PER_HOUR || "50"
      ),
    };
  }

  /**
   * Get private key from Sui CLI keystore (~/.sui/sui_config/)
   * This reads from the USER'S LOCAL MACHINE ONLY - never stored in npm or committed to git
   * Priority: Sui CLI keystore (~/.sui/sui_config/) → .env PRIVATE_KEY (local only)
   *
   * SECURITY: Private keys are NEVER logged, exported, or published to npm
   */
  private getPrivateKeyFromSuiCli(): string | null {
    try {
      const suiConfigDir = join(homedir(), ".sui", "sui_config");

      // 1. Read active address from client.yaml
      const clientYamlPath = join(suiConfigDir, "client.yaml");
      if (!existsSync(clientYamlPath)) {
        return null; // Sui CLI not configured
      }

      const clientYaml = readFileSync(clientYamlPath, "utf-8");
      const clientConfig = yaml.parse(clientYaml);
      const activeAddress = clientConfig.active_address;

      if (!activeAddress) {
        console.warn("⚠️  No active address found in Sui CLI config");
        return null;
      }

      // 2. Read keystore
      const keystorePath = join(suiConfigDir, "sui.keystore");
      if (!existsSync(keystorePath)) {
        console.warn("⚠️  Sui keystore not found at", keystorePath);
        return null;
      }

      const keystoreContent = readFileSync(keystorePath, "utf-8").trim();
      const keystoreLines = keystoreContent
        .split("\n")
        .filter((line) => line.trim());

      // 3. Find the keypair for active address
      // Keystore format: [scheme] publickey | privatekey | address
      for (const line of keystoreLines) {
        try {
          const entry = JSON.parse(line);
          if (entry && typeof entry === "string") {
            // Try to parse as base64-encoded entry
            const decoded = Buffer.from(entry, "base64").toString("utf-8");
            const parts = decoded.split(":");
            if (parts.length >= 3) {
              const entryAddress = parts[2];
              if (entryAddress === activeAddress) {
                // Found the keypair for active address
                const privateKeyPart = parts[1];
                return `suiprivkey1${Buffer.from(privateKeyPart).toString(
                  "base64"
                )}`;
              }
            }
          }
        } catch (e) {
          // Try alternate parsing - keystore might store raw base64
          try {
            const decoded = Buffer.from(line, "base64").toString("utf-8");
            const parts = decoded.split(":");
            if (parts.length >= 3 && parts[2] === activeAddress) {
              const privateKeyPart = parts[1];
              return `suiprivkey1${Buffer.from(privateKeyPart).toString(
                "base64"
              )}`;
            }
          } catch (e2) {
            continue; // Try next entry
          }
        }
      }

      // Keystore found but no matching address
      return null;
    } catch (error) {
      // Silently fall back to .env - Sui CLI might not be installed
      return null;
    }
  }

  static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  getConfig(): Config {
    return this.config;
  }

  getSuiRpcUrl(): string {
    return getFullnodeUrl(this.config.suiNetwork);
  }

  validateConfig(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (this.config.packageId === "0x0") {
      errors.push("PACKAGE_ID must be set to deployed contract address");
    }

    if (this.config.maxFileSizeMB <= 0) {
      errors.push("MAX_FILE_SIZE_MB must be greater than 0");
    }

    if (this.config.uploadRateLimitPerHour <= 0) {
      errors.push("UPLOAD_RATE_LIMIT_PER_HOUR must be greater than 0");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

export const config = ConfigManager.getInstance().getConfig();
