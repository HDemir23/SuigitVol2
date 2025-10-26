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

A decentralized GitHub implementation on the Sui blockchain with Walrus storage for file content. Create repositories, manage branches, and collaborate via pull requests—all on-chain.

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
- **Grant/Revoke Access** - Control who can access private repositories
- **Public Option** - Make repositories public when needed

### Developer Experience
- **Interactive CLI Menu** - User-friendly menu when running without arguments
- **Command Aliases** - Short aliases for common commands (`ls`, `push`, `get`, `branches`, `prs`)
- **Input Validation** - Proper Sui object ID and parameter validation
- **Colored Output** - Clear status messages and progress indicators
- **Bulk Upload** - Upload entire folders with parallel processing
- **.gitignore Support** - Standard `.gitignore` format for excluding files
- **Browse Interactively** - Browse repos and files with guided navigation
- **Event-Driven** - Real-time updates via Sui events (no indexer needed)

## 📦 Installation

### Prerequisites
- **Node.js** 18+
- **Sui CLI** installed and configured (with an active address in `~/.sui/sui_config/`)
- **Walrus CLI** installed

### Option 1: Global NPM Installation (Recommended)

Install SuiGit globally from npm:

```bash
npm install -g suigit
```

Then use from anywhere:
```bash
suigit create-repo
suigit list
suigit upload
```

### Option 2: Local Development Installation

For development or local testing:

```bash
# Clone and install dependencies
npm install

# Build the project
npm run build

# Test locally with npm link
npm link

# Now you can use 'suigit' command from anywhere
suigit create-repo
```

### Configuration

The tool automatically uses your **Sui CLI active address** from `~/.sui/sui_config/client.yaml`. No additional configuration needed!

**Optional:** Override with environment variables in `frontend/.env`:

```env
SUI_NETWORK=testnet
PACKAGE_ID=0x81bebbbd57841a44faae752ca6998c0c2b00b6a55501ee60e60896fa1d76e6bb
WALRUS_PUBLISHER=https://publisher.walrus-testnet.sui.io
MAX_FILE_SIZE_MB=10
UPLOAD_RATE_LIMIT_PER_HOUR=50

# Optional: Override Sui CLI wallet (use only if needed)
PRIVATE_KEY=suiprivkey1...
```

**Security Note:** The `.env` file is NEVER published to npm and should NEVER be committed to git. Add it to `.gitignore`.

## 🚀 Quick Start

### Interactive Mode (Recommended - Easiest)
```bash
suigit
# Presents an interactive menu with all available operations
```

### Command Mode (for Scripting)
```bash
# Create a repository
suigit create-repo

# Upload files
suigit upload

# Create a branch
suigit create-branch

# Create and merge a pull request
suigit create-pr
suigit merge-pr
```

### Using Aliases (Shortcuts)
```bash
suigit ls              # List repositories
suigit push            # Upload files
suigit get             # Download files
suigit branches        # Branch management
suigit prs             # Pull request operations
```

### For Local Development
If using `npm link` instead of global installation:
```bash
npm run cli                    # Interactive menu
npm run cli create-repo        # Create repo
npm run cli ls                 # List repos
```

## 📋 Command Reference

### Repository Management
| Command | Alias | Description |
|---------|-------|-------------|
| `create-repo` | - | Create a new repository (private by default) |
| `list` | `ls` | List all your repositories |
| `browse` | - | Browse repositories and files interactively |
| `show <id>` | - | Show repository details, files, and commits |

### File Operations
| Command | Alias | Description |
|---------|-------|-------------|
| `upload` | `push` | Upload file or folder to repository |
| `download` | `get` | Download file from repository |

### Commits & Tracking
| Command | Description |
|---------|-------------|
| `commit` | Create manual commit with specified files |
| `commit-incremental` | Auto-detect changes and upload only modified files |

### Branch Management
| Command | Alias | Description |
|---------|-------|-------------|
| `create-branch` | `branches` | Create new branch in repository |
| `delete-branch` | - | Delete branch from repository |

### Pull Requests
| Command | Alias | Description |
|---------|-------|-------------|
| `create-pr` | `prs` | Create pull request from source to target branch |
| `merge-pr` | - | Merge approved pull request (owner only) |
| `close-pr` | - | Close pull request without merging |

### Privacy & Access Control
| Command | Description |
|---------|-------------|
| `set-public` | Make private repository publicly accessible |
| `set-private` | Make public repository private |
| `grant-access` | Grant wallet access to private repository |
| `revoke-access` | Revoke wallet access from private repository |

## 🔐 Repository Privacy Model

### Default Behavior
- **All repositories are created as PRIVATE**
- Only the owner can initially access them
- Use `set-public` to make accessible to everyone

### Private Repository Access Control
1. **Owner** - Full access to all operations
2. **Collaborators** - Can create branches and pull requests (if added)
3. **Granted Access** - Custom users added via `grant-access`
4. **Public** - Anyone can read/download (when set-public)

### Permission Matrix
| Operation | Owner | Collaborators | Public |
|-----------|-------|---------------|--------|
| View/Download | ✅ | ✅ | ✅ |
| Upload Files | ✅ | ✅ (if private) | ✅ |
| Create Branch | ✅ | ✅ (if private) | ❌ |
| Create PR | ✅ | ✅ (if private) | ❌ |
| Merge PR | ✅ | ❌ | ❌ |
| Delete Branch | ✅ | ❌ | ❌ |
| Set Privacy | ✅ | ❌ | ❌ |
| Grant Access | ✅ | ❌ | ❌ |

## 📁 Using .gitignore

Create a `.gitignore` file in your project root to exclude files from uploads:

```gitignore
# Dependencies
node_modules/
.venv/

# Build outputs
dist/
build/

# Environment
.env
.env.local

# Logs
*.log
logs/

# IDE
.vscode/
.idea/

# OS
.DS_Store
Thumbs.db

# Negation example - upload despite being a log
!important.log
```

See `.gitignore.example` for more patterns.

## 💡 Example Workflows

### Creating Your First Repository
```bash
suigit
→ Select "Create a new repository"
→ Enter name: "my-project"
→ Enter description: "My awesome project"
→ Note: Repository ID shown (save this!)
```

### Collaborative Development
```bash
# 1. Create repository (private by default)
suigit create-repo

# 2. Create branches
suigit create-branch
→ Branch: main, Commit: initial
suigit create-branch
→ Branch: develop, Commit: initial

# 3. Create PR
suigit create-pr
→ Title: "Add feature X"
→ Source: develop, Target: main

# 4. Merge PR (as owner)
suigit merge-pr
→ PR ID: 0

# 5. Make public (optional)
suigit set-public
```

### Uploading With .gitignore
```bash
# Create .gitignore in project
echo "*.log" > .gitignore
echo "node_modules/" >> .gitignore

# Upload - will skip ignored files
suigit upload
→ 25 files found, 3 skipped by .gitignore
→ Uploading 22 files...
```

## 🏗️ Architecture

```
┌─────────────┐
│  CLI User   │
└──────┬──────┘
       │
       ▼
┌──────────────────┐         ┌────────────────────┐
│  Interactive     │◄───────►│  Repository Service│
│  Menu & Commands │         │ (Blockchain Calls) │
└──────────────────┘         └─────────┬──────────┘
                                      │
                ┌─────────────────────┼──────────────────┐
                ▼                     ▼                  ▼
         ┌──────────────┐      ┌──────────────┐  ┌─────────────┐
         │ Sui Blockchain   │      │ Walrus Storage   │  │ Local Files │
         │ (Metadata)       │      │ (File Content)   │  │ (.gitignore) │
         └──────────────┘      └──────────────┘  └─────────────┘
```

## 📖 For Developers

### Project Structure
```
SuigitVol2/
├── contracts/sui_git/        # Move smart contracts
│   └── sources/sui_git.move  # Main contract logic
├── frontend/                 # TypeScript CLI
│   ├── src/
│   │   ├── cli.ts           # CLI commands and menu
│   │   ├── repository.ts    # Blockchain interactions
│   │   ├── walrus.ts        # Walrus storage integration
│   │   ├── config.ts        # Configuration manager
│   │   └── gitsuiignore.ts  # .gitignore pattern matching
│   └── dist/                # Compiled JavaScript
└── README.md                # This file
```

### Build and Development
```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run CLI with TypeScript (dev mode)
npm run cli:dev create-repo

# Run compiled CLI (production)
npm run cli create-repo
```

## ⚙️ Configuration

Create or edit `.env` file in `frontend/` directory:

```env
# Sui Network
SUI_NETWORK=testnet

# Smart Contract Package ID (from deployment)
PACKAGE_ID=0x...

# Walrus Publisher URL
WALRUS_PUBLISHER=https://publisher.walrus-testnet.sui.io

# Private Key (optional - will use temporary keypair if not provided)
PRIVATE_KEY=suiprivkey1...

# Upload limits
MAX_FILE_SIZE_MB=10
UPLOAD_RATE_LIMIT_PER_HOUR=50
```

## 🔗 Smart Contract

The Move smart contract supports:
- Repository creation with owner tracking
- File upload with Walrus blob ID storage
- Commit history tracking
- Branch management (create/delete)
- Pull request system (create/merge/close)
- Privacy control (private/public/access lists)
- Event emission for real-time updates

**Deployed Package ID:** Update in config.ts after deployment

## 🧪 Testing

Test the interactive menu:
```bash
npm run cli
# Choose options from the menu to test all features
```

Test specific commands:
```bash
npm run cli create-repo
npm run cli list
npm run cli show <repo-id>
```

## 📝 License

This project is part of the SuiGit decentralized version control system.

## 🤝 Contributing

Contributions welcome! Areas for enhancement:
- Web UI/frontend
- Additional storage providers beyond Walrus
- Advance diff/merge capabilities
- Repository templates
- CI/CD integration hooks

---

**Made with ❤️ for decentralized collaboration on Sui**
