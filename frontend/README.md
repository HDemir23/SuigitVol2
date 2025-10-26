```
╔════════════════════════════════════════════════════════╗
║                                                        ║
║   ███████╗██╗   ██╗██╗ ██████╗ ██╗████████╗            ║
║   ██╔════╝██║   ██║██║██╔════╝ ██║╚══██╔══╝            ║
║   ███████╗██║   ██║██║██║  ███╗██║   ██║               ║
║   ╚════██║██║   ██║██║██║   ██║██║   ██║               ║
║   ███████║╚██████╔╝██║╚██████╔╝██║   ██║               ║
║   ╚══════╝ ╚═════╝ ╚═╝ ╚═════╝ ╚═╝   ╚═╝               ║
║                                                        ║
║        Decentralized GitHub on Sui Blockchain          ║
║                                                        ║
║   🌿 Repositories • 🔐 Privacy • 🚀 Decentralized       ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
```

# 🌿 SuiGit - Decentralized GitHub on Sui

A decentralized GitHub implementation on the Sui blockchain with Walrus storage for file content. Create repositories, manage branches, and collaborate via pull requests—all on-chain. **Works with your existing Sui CLI wallet!**

## ⚡ Quick Start (30 seconds)

```bash
# Prerequisites: Node.js 18+, Sui CLI configured
npm install -g suigit

# That's it! Uses your Sui CLI wallet automatically
suigit
```

## ✨ Features

### Core Functionality
- **Decentralized Repositories** - Create and manage repos on Sui blockchain
- **Walrus Storage** - Files stored in decentralized Walrus blob storage
- **Version Control** - Commit history and file versioning
- **Branches** - Create and delete branches for parallel development
- **Pull Requests** - Create, merge, and close PRs for collaborative development
- **Incremental Commits** - Smart file change detection and upload only changed files

### Privacy & Security
- **Private by Default** - All repositories are private by default
- **Fine-grained Access Control** - Owner, collaborators, and custom access lists
- **Auto Wallet Detection** - Automatically uses your Sui CLI active address
- **No Key Management** - Reads from your Sui keystore (no hardcoded keys)

### Developer Experience
- **Interactive CLI Menu** - User-friendly menu when running without arguments
- **Command Aliases** - Short aliases for common commands (`ls`, `push`, `get`, `branches`, `prs`)
- **Bulk Upload** - Upload entire folders with parallel processing
- **.gitignore Support** - Standard `.gitignore` format for excluding files
- **Colored Output** - Beautiful terminal UI with emojis

## 🚀 Commands

### Interactive Menu (Recommended)
```bash
suigit
# Choose from categorized options
```

### Core Commands
```bash
suigit create-repo          # Create a new repository
suigit list                 # List your repositories (alias: ls)
suigit upload               # Upload files (alias: push)
suigit download             # Download files (alias: get)
suigit create-branch        # Create a branch (alias: branches)
suigit create-pr            # Create pull request (alias: prs)
suigit merge-pr             # Merge pull request
suigit set-public           # Make repo public
suigit set-private          # Make repo private
suigit grant-access         # Grant wallet access
suigit revoke-access        # Revoke wallet access
```

## 📋 Configuration

Works **out of the box** with Sui testnet! Configuration is optional.

### Auto-Configuration
- ✅ Automatically uses **Sui CLI wallet** from `~/.sui/sui_config/`
- ✅ Defaults to **Sui testnet**
- ✅ Preconfigured **package ID** for contracts
- ✅ No setup required!

### Optional: Custom Configuration

Create `.env` in your project directory:
```env
# Network: testnet, mainnet, devnet
SUI_NETWORK=testnet

# Contract package ID (optional - defaults to deployed address)
PACKAGE_ID=0x81bebbbd57841a44faae752ca6998c0c2b00b6a55501ee60e60896fa1d76e6bb

# Walrus storage (optional)
WALRUS_PUBLISHER=https://publisher.walrus-testnet.walrus.space

# Upload limits (optional)
MAX_FILE_SIZE_MB=10
UPLOAD_RATE_LIMIT_PER_HOUR=50
```

Or configure globally in `~/.suigit/.env`:
```bash
mkdir -p ~/.suigit
echo "PACKAGE_ID=0x..." > ~/.suigit/.env
```

## 💡 Example Workflows

### Create Your First Repository
```bash
suigit create-repo
# Enter repository name and description
# → Repository is created (private by default)
```

### Upload Files
```bash
# Create .gitignore first (optional)
echo "node_modules/" > .gitignore
echo "*.log" >> .gitignore

# Upload files
suigit upload
# → Respects .gitignore patterns
# → Uploads to Walrus storage
```

### Collaborate with Team
```bash
# 1. Grant access to team member
suigit grant-access
→ Repository ID: <your-repo-id>
→ Wallet address: <team-member-address>

# 2. Team member can now create branches and PRs
# 3. You can merge their PRs
suigit merge-pr
```

### Use as Public Open-Source
```bash
suigit set-public
# → Anyone can now view/download your repository
```

## 📊 System Requirements

- **Node.js** 18+
- **Sui CLI** installed and configured (`sui client setup`)
- **Walrus CLI** installed (for advanced features)

## 🔐 Security & Privacy

- ✅ **Private by Default** - Repositories are private until you make them public
- ✅ **No Private Keys in npm** - Reads from your local Sui CLI keystore
- ✅ **No Servers** - Everything is on-chain and decentralized
- ✅ **Transparent** - All transactions recorded on blockchain

## 🏗️ How It Works

```
┌─────────────┐
│   SuiGit    │
│    CLI      │
└──────┬──────┘
       │
  ┌────┴────────────┐
  │                 │
┌─▼──────────────┐ ┌▼──────────────┐
│ Sui Blockchain │ │ Walrus Storage │
│  - Metadata    │ │  - File Content│
│  - History     │ │  - Blob IDs    │
└────────────────┘ └────────────────┘
```

## 📚 Documentation

- **Full Guide**: https://github.com/yourusername/suigit
- **GitHub Issues**: Report bugs or request features
- **Smart Contract**: https://github.com/yourusername/suigit/tree/main/contracts

## 🤝 Contributing

Contributions welcome! Areas for improvement:
- Web UI/Dashboard
- Additional storage providers
- Advanced diff/merge
- CI/CD integration hooks

## 📝 License

MIT - See LICENSE file for details

## 🎓 Learn More

- **Sui Blockchain**: https://sui.io
- **Walrus Storage**: https://walrus.space
- **decentralized.com**: Decentralization in action

---

**Made with ❤️ for decentralized collaboration on Sui**

Questions? Open an issue on GitHub or check the full documentation!
