# Module 1 – Introduction to Sui  
**Delivery window:** Day 1 (09:00–12:30) and Day 2 (09:00–11:00)  
**Audience:** University students, Web2 developers, crypto-curious professionals  
**Module goals:**  
- Explain blockchain fundamentals and Sui's object-centric model  
- Demonstrate Sui wallet setup, testnet faucet usage, and key CLI commands  
- Guide the audience through minting a simple NFT and sending tokens  

---

## High-Level Run of Show
- **Day 1 – Morning (09:00–10:30):** Welcome, expectations, blockchain overview (Slides 1–7)  
- **Day 1 – Late Morning (10:45–12:15):** Traditional token model vs Sui objects, object composability workshop (Slides 8–27)  
- **Day 1 – Wrap (12:15–12:30):** Reflection and Q&A  
- **Day 2 – Morning (09:00–10:15):** Wallet setup, faucet exercise, interface tour (Slides 28–30)  
- **Day 2 – Mid-Morning (10:30–11:00):** CLI installation overview, command walkthrough, explorer demo (Slides 31–35)  
- **Day 2 – Close (11:00):** Quiz, recap, next steps (Slides 36–38)  

> **Facilitator notes:** Keep a running parking lot for advanced questions. Encourage participants to follow along on laptops. If bandwidth is limited, demo from a single machine and share screenshots via chat.

---

## Detailed Script and Slide Notes

### Slide 1 – Sui 101: Introduction to Sui  
**Time:** 09:00–09:10  
**Talk track:**  
- "Welcome everyone to the first module of our Sui deep dive. Over the next two days we will go from foundational blockchain concepts all the way to building on Sui. Today we focus on understanding what Sui is and why it is different."  
- "Our audience ranges from students to Web2 engineers to the crypto-curious. I will balance conceptual clarity with hands-on examples so everyone can follow along."  
**Engagement:** Quick raise-of-hands poll: Who has deployed a smart contract before? Who has used a crypto wallet?  
**Facilitator prep:** Share expectations slide as a printed handout if possible.  
**Transition:** Set context for learning objectives on the next slide.

### Slide 2 – Learning Objectives  
**Time:** 09:10–09:15  
**Talk track:**  
- "By the end of this module you will be able to describe how Sui approaches assets, set up a wallet, and mint a simple NFT. We will also touch on the command-line tooling you will use in later modules."  
- "Treat these objectives as checkpoints—we will pause for exercises to make sure everyone achieves them."  
**Engagement:** Ask participants to note which objective excites or worries them; invite two volunteers to share.  
**Transition:** "To appreciate what Sui changes, we first need a refresher on blockchain basics."

### Slide 3 – What Is a Blockchain?  
**Time:** 09:15–09:25  
**Talk track:**  
- "A blockchain is a distributed ledger: a tamper-resistant log replicated across many computers. Transactions are grouped into blocks, agreed upon via consensus, and become part of an immutable history."  
- "Transparency means anyone can verify the ledger, while immutability provides trust without centralized intermediaries. However, decentralization brings constraints: throughput, latency, storage, and development complexity."  
- "We will revisit these trade-offs when comparing Sui to other chains."  
**Visual callout:** Point to "distributed ledger" while showing a simplified network diagram on a whiteboard.  
**Engagement:** Invite the audience to share one real-world system that could benefit from immutability (supply chain, voting, etc.).  
**Transition:** Introduce common blockchain applications.

### Slides 4–5 – Blockchain Use Cases  
**Time:** 09:25–09:40  
**Talk track:**  
- "On Slide 4 we have gaming and metaverse scenarios. True ownership matters here—players want to take assets across experiences. Traditional games keep items on centralized servers. Blockchains like Sui enable player custody and interoperability."  
- "Slide 5 highlights DeFi and supply chain. DeFi removes intermediaries, enabling programmable money. Supply chains gain provenance tracking and anti-counterfeiting transparency."  
- "These use cases demand a chain that can handle high throughput, low latency, and complex asset logic—precisely the design space Sui targets."  
**Engagement:** Split the room into two groups; assign each a use case to brainstorm a Sui-powered idea. Let them share one idea after 5 minutes.  
**Transition:** Lead into "What is Sui?" by summarizing requirements discovered during brainstorming.

### Slide 6 – What Is Sui?  
**Time:** 09:40–09:50  
**Talk track:**  
- "Sui is a high-performance Layer 1 blockchain built by Mysten Labs. It prioritizes low-latency transaction confirmation and horizontal scalability."  
- "Unlike many Layer 1 chains, Sui treats assets as first-class objects rather than entries in an account-balance map. This object-centric model enables parallel execution, granular access control, and richer composability."  
- "Sui uses the Move programming language, originally created for Diem. Move brings strong safety guarantees around resource management, which pairs nicely with Sui's object model."  
**Engagement:** Ask: "What challenges have you encountered with traditional account-based chains?" Capture responses on a flipchart to reference later.  
**Transition:** Preview the next slide on the object model.

### Slide 7 – How Is Sui Different? Object-Centric Model  
**Time:** 09:50–10:05  
**Talk track:**  
- "In Sui, assets are objects with unique IDs. They can store data, enforce rules, and be mutated or transferred under well-defined policies."  
- "This differs from account-based chains like Ethereum where ownership is an entry in a shared contract storage. In Sui, you hold the object. Ownership transfers are explicit and tracked per object."  
- "This model supports safe asset composition—for example, wrapping an NFT inside a game character object with permissions."  
**Demonstration:** Use a diagram to show object ownership tree: `Account -> Inventory Object -> Sword Object`.  
**Engagement:** Prompt participants to imagine a composite asset in their domain and share how object ownership would help.  
**Transition:** "To appreciate why this matters, let us contrast with the conventional token approach."

> **Break (10 minutes) – 10:05–10:15**  
Encourage participants to stretch. Display a timer.

### Slides 8–15 – Tokens Yesterday: Sequential Story  
**Time:** 10:15–10:45  
**Talk track (across slides):**  
- "Slides 8–15 walk through an account-based token contract. Alice requests a token, the contract updates a balance table, and transfers occur by modifying entries."  
- "Notice how the smart contract, not Alice or Bob, ultimately controls the token. Users just have balances in a table."  
- "Each slide adds a layer: request, transfer, balance update. The key takeaway is that balances are abstract—they rely on the contract's honesty and availability."  
- "This model makes composability difficult. If Alice wants to lend the token or embed it into another application, she must trust the contract's API. There is no tangible asset she can pass around."  
**Facilitator tip:** Move through Slides 8–15 quickly, narrating the chain of events. Use a laser pointer to highlight how tokens remain inside the contract box.  
**Engagement:** Pause on Slide 15 and ask: "What risks arise when the contract is compromised? Why can't Alice use her asset outside this contract?"  
**Transition:** "Now let's see how Sui's Move-based approach changes this narrative."

### Slides 16–23 – Tokens in Sui/Move  
**Time:** 10:45–11:10  
**Talk track:**  
- "Slides 16–20 introduce Sui's perspective. When the token is created, an actual object is minted and owned by Alice. She holds a resource that lives under her address."  
- "Transfers in Slides 21–23 happen by passing the object, not by editing someone else's balance entry. Alice can interact with Bob directly because she owns the asset."  
- "Even if the original smart contract disappears, Alice still has her object. She can lend it, compose it into other structures, or leverage it in DeFi protocols that know how to accept that object type."  
- "Note the layers: the Move smart contract defines the object's behavior; Sui enforces ownership rules; your address maintains custody."  
**Engagement:** Encourage questions about security: "How does Sui prevent double-spend?" Discuss consensus and the ability to parallelize independent object transactions.  
**Transition:** Tease the upcoming deep dive on composability.

### Slides 24–27 – Move Object Composability Workshop  
**Time:** 11:10–11:45  
**Talk track:**  
- "These slides prompt us to explore composability. Move allows structurally combining objects—think of building blocks."  
- "Example scenario: a game character object holds inventory objects; each inventory item might itself wrap ability objects. Move's type system ensures only valid compositions occur."  
- "Another example: a DeFi liquidity position object owns two coin objects and metadata about fees. You can package it, move it across protocols, and guarantee the underlying assets travel with it."  
**Hands-on activity (20 minutes):**  
1. Split participants into small groups.  
2. Ask each group to sketch (on paper or shared docs) an object model for a scenario relevant to them.  
3. Prompt them to identify object IDs, child objects, and permissions (who can mutate what).  
4. Reconvene and have two groups present. Discuss how Move code might enforce the relationships.  
**Facilitator tip:** Capture recurring patterns (ownership tree, capability tokens) on a whiteboard for reference in later modules.  
**Transition:** Summarize key insights and prepare to close the morning session.

### Day 1 Wrap-Up (Slides 28 Placeholder)  
**Time:** 11:45–12:15  
**Activity:**  
- Although Slide 28 focuses on wallet setup, pause here to debrief the morning's conceptual content before moving into tooling.  
- Run a quick reflective exercise: "Write down one concept that clicked and one question you still have." Invite two volunteers to share.  
- Preview Day 2's practical session so participants know to bring laptops ready for software installation.  
**Homework:** Ask attendees to install the latest version of either Google Chrome or a compatible browser for wallet extensions, and ensure they can access the internet.

> **Lunch Break – Day 1 (12:15–13:15).** Module 1 pauses here; resume on Day 2 for hands-on work.

---

## Day 2 – Hands-On Exploration

### Slide 28 – Set Up Your Sui Wallet (Slush)  
**Time:** 09:00–09:15  
**Talk track:**  
- "Welcome back. Today we bring the concepts to life. We start by installing the Slush wallet, a community-built Sui wallet extension."  
- "Follow the installation steps: go to the Chrome Web Store (or provided link), click Add to Chrome, and pin the extension."  
- "The wallet will prompt you to back up your seed phrase. Stress that this phrase is the only recovery method—store it offline, never share it, do not screenshot it."  
- "After setup, note your wallet address. We will use it to request testnet SUI."  
**Live demo:** Share your screen and walk through the installation. Pause to help participants who encounter browser or permissions issues.  
**Safety reminder:** Emphasize that we are on Sui testnet; real funds are not at risk.  
**Transition:** Move to the faucet slide for obtaining test tokens.

### Slide 29 – Get SUI from the Faucet  
**Time:** 09:15–09:25  
**Talk track:**  
- "Navigate to https://faucet.sui.io. Paste your wallet address and request tokens. The faucet will send a small amount of testnet SUI to your address."  
- "If the faucet rate-limits you, wait a few minutes or use an alternate faucet link provided in the resource sheet."  
- "Confirm the transaction by checking the in-wallet activity feed or by using the Sui Explorer, which we will cover shortly."  
**Hands-on checkpoint:** Ensure every participant receives tokens. Pair attendees to verify each other's transaction IDs.  
**Troubleshooting tips:** For failed requests, verify the network selection in the wallet (Testnet vs Mainnet) and confirm there are no extra spaces in the address.  
**Transition:** Explore the wallet interface.

### Slide 30 – Explore Your Wallet Interface  
**Time:** 09:25–09:40  
**Talk track:**  
- "The wallet shows your token balance and minted NFT collections. Walk through each tab: Assets, NFTs, Activity, Settings."  
- "Show how to copy the address, switch networks, and connect to dApps. Highlight security settings like enabling wallet lock and biometric authentication."  
- "Discuss best practices: verifying the URL before connecting, reviewing permissions, revoking access to unused dApps."  
**Interactive exercise:** Ask participants to identify one feature they find intuitive and one they find confusing. Collect responses in chat or on sticky notes.  
**Transition:** Lead into CLI tooling as complementary to the wallet.

### Slide 31 – Intro to the Sui CLI  
**Time:** 09:40–09:50  
**Talk track:**  
- "The Sui CLI is the developer's Swiss Army knife. You can manage accounts, deploy Move packages, interact with objects, and submit transactions."  
- "CLI usage pairs well with the wallet: the wallet handles user experience, the CLI offers full control and scripting."  
- "We will not install during class to save time, but I will outline the process and core commands that you will practice in labs."  
**Transition:** Move to installation instructions.

### Slide 32 – Install Sui CLI  
**Time:** 09:50–10:00  
**Talk track:**  
- "On macOS or Linux, use Homebrew: `brew install sui`. On Windows, use Chocolatey: `choco install sui`."  
- "If you prefer building from source, follow docs.sui.io/guides/developer/getting-started/sui-install for prerequisites like Rust and CMake."  
- "After installation, run `sui --version` to confirm."  
**Facilitator note:** Provide a supplemental PDF with step-by-step installation instructions and screenshots.  
**Transition:** Introduce the core commands from the next slide.

### Slide 33 – CLI Command Walkthrough  
**Time:** 10:00–10:20  
**Talk track:**  
- "We focus on three commands today: `sui client new-address`, `sui client transfer-sui`, and `sui client call`."  
- "Demo: `sui client new-address` generates a new keypair and address. Discuss the importance of storing the generated mnemonic securely."  
- "`sui client transfer-sui --to <addr> --sui-coin-object-id <id> --amount <amount>` moves tokens. Show how to list owned coin objects using `sui client objects` to retrieve the coin ID."  
- "`sui client call --package <pkg> --module <mod> --function <fun>` executes Move functions. Explain arguments, type arguments, and gas options."  
- "Highlight that each command yields transaction digests that can be inspected in the explorer."  
**Hands-on (optional lab):** If participants already installed the CLI, allow 10 minutes for them to generate a test address and attempt a small transfer to a peer. Otherwise, walk through commands conceptually using screenshots.  
**Transition:** Show how to verify transactions in Sui Explorer.

### Slide 34 – Basic Transactions: Mint an NFT, Send Tokens  
**Time:** 10:20–10:35  
**Talk track:**  
- "We will simulate the workflow: create an NFT package, call the mint function, and observe the new object in the wallet and explorer."  
- "Outline the Move package structure: `sources/` with `.move` files, `Move.toml` manifest. Mention that Module 4 dives into coding; for now we trace the high-level steps."  
- "Demonstrate a sample mint command using the CLI, showing where to plug in package ID and function name."  
- "Highlight the object ID of the minted NFT and how ownership is visible in the wallet."  
**Activity:** Provide a pre-built Move package for participants to deploy after the session. Explain how to use `sui move build` and `sui client publish` (mention that publishing requires more gas on mainnet but is free on testnet).  
**Transition:** Encourage participants to view their transactions in the explorer next.

### Slide 35 – View Your Address in Sui Explorer  
**Time:** 10:35–10:45  
**Talk track:**  
- "Visit https://suivision.xyz, paste your address, and explore the tabs: Overview, Objects, Transactions."  
- "Show how to filter by object type, inspect transaction arguments, and verify gas fees."  
- "Point out the difference between owned objects and shared objects. Explain why some Move modules publish shared objects (e.g., global state) while others mint owned objects."  
**Interactive prompt:** Ask attendees to locate the transaction digest from their faucet request and share what the explorer reveals (timestamp, status, gas used).  
**Transition:** Prepare to assess understanding with the quiz.

### Slide 36 – Quiz Time  
**Time:** 10:45–10:55  
**Format:** 5-question interactive quiz (could use Kahoot or Poll Everywhere). Sample questions:  
1. "What core advantage does Sui's object model provide over account-based ledgers?"  
2. "Which command creates a new address in Sui CLI?"  
3. "Why is the seed phrase critical when setting up a wallet?"  
4. "How do you verify the success of a faucet transaction?"  
5. "What Move feature enables composing multiple assets together?"  
**Debrief:** Discuss answers, clarify misconceptions, and revisit slides if needed.  
**Transition:** Move to summary and resources.

### Slide 37 – Summary and Resources  
**Time:** 10:55–11:05  
**Talk track:**  
- "We covered what blockchains are, how Sui differentiates itself, and how to get hands-on with wallets and CLI tools."  
- "Bookmark docs.sui.io for developer guides, forums.sui.io for community discussions, and blog.sui.io for announcements."  
- "Encourage you to subscribe to the developer newsletter and join the Sui Discord for support."  
**Call to action:** Invite participants to complete a post-session survey and share one thing they plan to build or explore.  
**Transition:** Final thanks slide.

### Slide 38 – Thank You  
**Time:** 11:05–11:10  
**Talk track:**  
- "Thank you for participating. Module 2 will dive into the Move language fundamentals, so review today's material and ensure your environment is ready."  
- "Stick around for optional office hours or performance troubleshooting if needed."  
**Closing:** Invite remaining questions, remind them of the parking lot list, and share contact information for follow-up.

---

## Appendices

### A. Optional Pre-Reads
- Sui whitepaper (executive summary)  
- Move language book, chapters 1–3  
- Blog post: "Object Ownership in Sui"

### B. Troubleshooting Checklist
- Wallet install fails: verify browser version, disable conflicting extensions, restart browser.  
- Faucet returns error: ensure correct network, wait before retrying, use alternate faucet link.  
- CLI command not found: confirm PATH includes Homebrew or Chocolatey bin directories.  
- Transaction pending in explorer: check network status page, retry with higher gas budget if needed.

### C. Equipment and Resources
- Projector or large display for slide walkthrough  
- Reliable Wi-Fi for downloads and faucet requests  
- Pre-shared QR code linking to resource bundle (docs, CLI install guide, Move package examples)  
- Timer app for managing breaks and activities  

> **Reminder:** Adjust pacing on the fly. If participants struggle with the wallet setup, extend that section and shorten the quiz. The goal is comprehension, not rushing through slides.

