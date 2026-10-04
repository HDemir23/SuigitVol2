# Module 4 – Building a dApp on Sui  
**Delivery window:** Day 4 & Day 5 (two-day build sprint, 09:00–17:00 each day)  
**Audience:** Participants who completed Modules 1–3; comfortable with Move, capabilities, PTBs, and CLI tooling  
**Module goals:**  
- Architect a full-stack Sui dApp: Move backend, TypeScript/React frontend, wallet connectivity, and deployment  
- Master Sui TypeScript SDK and dApp Kit patterns for calling smart contracts from the browser  
- Implement secure wallet integration with signing, authorization flows, and network management  
- Build, test, and deploy an NFT minting application with marketplace extension  
- Establish best practices for environment configuration, CI/CD, and observability  
- Produce a polished demo with documented architecture, user flows, and future roadmap  

---

## Two-Day Run of Show

### **Day 4 – Backend Foundations & API Integration**
- **09:00–09:30:** Welcome, project vision, review of prerequisites (Slides 1–2)  
- **09:30–10:45:** Backend refresher – Move module for NFT minting & listings (Slide 5, backend focus)  
- **11:00–12:30:** API layer – using Sui TypeScript SDK to call entry functions (Slide 3)  
- **13:30–15:00:** Wallet integration deep dive – dApp Kit providers, ConnectButton customization (Slide 4)  
- **15:15–17:00:** Lab 1 – Build a Node/TypeScript service layer, expose REST/GraphQL endpoints, add unit tests  

### **Day 5 – Frontend, UX, and Deployment**
- **09:00–09:30:** Day 4 recap, align on deliverables (Slides 1–2)  
- **09:30–10:45:** React frontend architecture – state management, hooks, network switching (Slides 3–4)  
- **11:00–12:30:** NFT minting UI & PTB orchestration in the browser (Slide 5)  
- **13:30–15:00:** Lab 2 – Integrate marketplace listing flow, event subscriptions, explorer links (Slide 6)  
- **15:15–16:30:** Deployment & observability – testnet deployment, monitoring, security review  
- **16:30–17:00:** Demo prep, presentation coaching, Q&A (Slide 7)  

> **Facilitator notes:**  
> - Provide a GitHub repo with `backend/` (Move & scripts) and `frontend/` (React) scaffolds.  
> - Offer optional Docker setup for those who prefer containerized dev environments.  
> - Maintain an `#support` chat channel for debugging Sui CLI, wallet permissions, or SDK errors.  

---

## Detailed Script and Slide Notes

### Slide 1 – Building a dApp on Sui  
**Time:** Day 4, 09:00–09:20  
**Talk track:**  
- "Welcome to the capstone phase. Over the next two days we will transform our knowledge into a production-ready Sui dApp. The focus is an NFT minting and marketplace experience end-to-end."  
- "We will build a Move backend module, wire it through a TypeScript service layer, connect wallets, and ship a React UI. By Day 5 evening, you will have a demo to share."  
- "This module emphasizes system design: how components communicate, how we manage secrets, handle errors, and ensure a smooth user experience."  
**Engagement:** Ask participants to sketch (on sticky notes or digital whiteboard) their mental model of a Sui dApp architecture. Capture variations: pure client-side PTBs, client-server hybrids, on-chain automation.  
**Transition:** Present the agenda to show the two-day roadmap and set expectations.

### Slide 2 – Agenda  
**Time:** Day 4, 09:20–09:30  
**Talk track:**  
- "Our core segments: connecting frontends to smart contracts using the Sui TypeScript SDK; integrating wallets; building an NFT minting app; tackling practical exercises that evolve into our capstone."  
- "Day 4 focuses on backend and integration foundations. Day 5 brings user interface, PTBs in the browser, and deployment."  
- "We’ll end with demos—treat this as a hackathon with guided checkpoints."  
**Engagement:** Quick poll: how many plan to integrate a custom backend beyond the frontend? Adjust support for participants who want serverless vs server-based approaches.  
**Transition:** Dive into the Sui TypeScript SDK specifics (Slide 3).

---

### Slide 3 – Connecting Front-End to Sui Smart Contracts  
**Time:** Day 4, 11:00–12:30 (lecture + live coding) & Day 5, 09:30–10:00 (recap)  
**Talk track:**  
- "The Sui TypeScript SDK is our primary bridge between the browser (or server) and on-chain Move modules. It handles JSON-RPC requests, transaction building, and response parsing."  
- "At a high level, you instantiate `SuiClient` with a network RPC URL, then use it to fetch objects, call Move functions, or subscribe to events. Under the hood, it speaks to `fullnode`s, so performance depends on the node you choose."  
- "The dApp Kit adds React-native components: `SuiClientProvider` wraps RPC context, `WalletProvider` manages connected wallets, and `ConnectButton` bootstraps the login flow."  
- "The `useSuiClient` hook gives you a typed client. `useCurrentAccount` returns the active wallet address. Combine them to call your Move modules seamlessly."  
**Live coding walkthrough:**  
1. Initialize frontend project (if not already): `npx create-next-app@latest sui-dapp --typescript`.  
2. Install dependencies: `npm install @mysten/sui.js @mysten/dapp-kit @mysten/wallet-standard`.  
3. Wrap `App` component with providers:  
   ```tsx
   import { SuiClientProvider, WalletProvider } from '@mysten/dapp-kit';
   import { createNetworkConfig } from '@mysten/dapp-kit/network';
   const { network, config } = createNetworkConfig({
     localnet: { url: 'http://127.0.0.1:9000' },
     testnet: { url: 'https://fullnode.testnet.sui.io' },
   });
   export default function App({ Component, pageProps }: AppProps) {
     return (
       <SuiClientProvider networks={config} defaultNetwork="testnet">
         <WalletProvider autoConnect>
           <Component {...pageProps} />
         </WalletProvider>
       </SuiClientProvider>
     );
   }
   ```  
4. Use `ConnectButton`:  
   ```tsx
   import { ConnectButton } from '@mysten/dapp-kit';
   export function Header() {
     return <ConnectButton />;
   }
   ```  
5. Fetch wallet address using `useCurrentAccount`:  
   ```tsx
   const account = useCurrentAccount();
   console.log(account?.address);
   ```  
- Show how to call a Move entry function via PTB builder:  
   ```tsx
   const client = useSuiClient();
   async function mintNft(metadata: NftMetadata) {
     const txb = new TransactionBlock();
     txb.moveCall({
       target: `${packageId}::nft::mint`,
       arguments: [
         txb.pure.string(metadata.name),
         txb.pure.string(metadata.description),
         txb.pure.string(metadata.url),
       ],
     });
     const result = await signAndExecuteTransactionBlock({ transactionBlock: txb, options: { showEffects: true } });
     return result;
   }
   ```  
- Explain `signAndExecuteTransactionBlock` comes from wallet adapter context. Highlight error handling and toast notifications for UX feedback.  
**Advanced discussion:**  
- Compare direct PTB execution (client-only) vs sending serialized PTBs to a server for validation/signing. Outline security trade-offs.  
- Introduce subscription to events: use `client.subscribeEvent` to react to `Minted` events for real-time UI updates.  
**Hands-on exercise (45 minutes):**  
1. Participants set up the providers in their project.  
2. Implement a `useMintNft` custom hook that wraps the transaction logic and exposes status/loading state.  
3. Add error boundary to handle RPC failures.  
4. Test by calling a stub Move module (provided) that logs metadata.  
**Checkpoints:** Facilitators confirm each participant:  
- Has wallet connected and address displayed.  
- Can send a simple transaction (e.g., transfer 0 SUI) using PTB builder.  
- Understands how to switch networks (testnet vs localnet) via provider.  
**Transition:** With SDK integration ready, move into wallet behavior details on Slide 4.

---

### Slide 4 – Wallet Integration  
**Time:** Day 4, 13:30–15:00  
**Talk track:**  
- "Wallets play dual roles: identity provider and transaction signer. We must integrate them thoughtfully to avoid confusing users or exposing them to security risks."  
- "`WalletProvider` from dApp Kit handles the wallet standard interface. Under the hood, it detects installed wallets (Sui Wallet, Ethos, etc.), orchestrates connection, and provides a signing API."  
- "`ConnectButton` is customizable: swap styles, add network indicators, or create your own connect modal using `useWalletKit` hook."  
- "The `useCurrentAccount` hook returns metadata about the connected account—address, chains, features. Always check for `null` before using it."  
- "Beyond connection, consider user flows: network mismatch warnings, pending signature states, failure notifications, and session persistence."  
- "Implement `autoConnect` with caution—only for wallets that opt-in. Provide clear UI for disconnecting."  
**Security guidance:**  
- Validate chain ID before executing transactions to avoid signing on the wrong network.  
- Do not store private keys in local storage. Rely on wallet extensions/mobile connectors.  
- Use `signMessage` for off-chain authentication (e.g., verifying user in your backend).  
**Live demo:**  
1. Customize `ConnectButton` to display a user avatar using `account?.address`.  
2. Implement a `WalletStatusBar` component showing: network, address truncated, copy-to-clipboard, and balance fetched via `client.getBalance`.  
3. Show network switching:  
   ```tsx
   const { setNetwork } = useSuiClientContext();
   <button onClick={() => setNetwork('localnet')}>Use Localnet</button>
   ```  
- Add `useWalletKit` to manually open wallet modal:  
  ```tsx
  const { isOpen, open } = useWalletKit();
  ```  
**Hands-on lab (45 minutes):**  
1. Participants create a `WalletPanel` component with:  
   - Connect/disconnect control  
   - Display of balance, objects count  
   - Network switcher (testnet/localnet/mainnet stub)  
2. Add toast notifications using a library (e.g., `react-hot-toast`) for wallet events (connected, disconnected, failed).  
3. Persist last-selected network in local storage and restore on load.  
**Troubleshooting tips:**  
- If wallet connection fails, ensure `window` context is available (no SSR). Use dynamic import or `useEffect` gating.  
- To support mobile wallets, demo WalletConnect integration via dApp Kit connectors.  
**Transition:** With wallet flows established, shift to the Move backend powering the minting app.

---

### Slide 5 – Building an NFT Minting App (Move + Frontend)  
**Time:** Day 4, 09:30–10:45 (backend portion) & Day 5, 11:00–12:30 (frontend integration)  
**Talk track:**  
- "The NFT module forms the backbone. We will define an `NFT` struct with metadata, mint function, optional listing capability, and events."  
- "On the backend, our Move package will include modules:  
  - `nft.move`: minting logic, metadata storage, capability issuance  
  - `market.move`: listing and purchase flows using shared objects  
  - `events.move`: event definitions for `Minted`, `Listed`, `Purchased`"  
- "On the frontend, we call `mint` via PTB, display minted NFTs, list them for sale, and show transactions in explorers."  
**Move module walkthrough:**  
```move
module {{sender}}::nft {
    use std::string;
    use sui::tx_context::TxContext;
    use sui::object;
    use sui::event;
    use sui::transfer;

    struct NFT has key, store {
        id: UID,
        name: string::String,
        description: string::String,
        url: string::String,
        creator: address,
    }

    struct Minted has drop, store {
        id: UID,
        owner: address,
        timestamp: u64,
    }

    public entry fun mint(
        name: string::String,
        description: string::String,
        url: string::String,
        ctx: &mut TxContext
    ) {
        let nft = NFT {
            id: object::new(ctx),
            name,
            description,
            url,
            creator: ctx.sender(),
        };
        let id = object::id(&nft);
        event::emit(Minted { id, owner: ctx.sender(), timestamp: clock::now_seconds() });
        transfer::transfer(nft, ctx.sender());
    }
}
```  
- Explain metadata storage choices (strings vs dynamic fields for large data). Mention off-chain storage (IPFS, Arweave) with immutable URLs.  
- Introduce listing module: shared `Marketplace`, capability for sellers, price stored in `Coin<SUI>`.  
- Demo Move unit tests for minting and listing.  
**Frontend integration:**  
- Create `MintForm` component with fields for name, description, image URL.  
- Use `useMintNft` hook to submit PTB.  
- After minting, fetch NFT objects owned by user:  
  ```ts
  const objects = await client.getOwnedObjects({ owner: account.address, filter: { StructType: `${pkg}::nft::NFT` } });
  ```  
- Display NFTs in a gallery with metadata. Provide "List for Sale" button triggering listing PTB.  
- Use event subscription to update UI when minted/listed events fire.  
**Hands-on lab (90 minutes across both days):**  
1. Participants implement the Move module, run `sui move build` and `sui move test`.  
2. Publish to localnet/testnet via `sui client publish`.  
3. Integrate minting form on the frontend, confirm minted NFTs appear in wallet.  
4. Add toast notifications on success/failure.  
5. Create a "View in Explorer" link using transaction digest.  
**Stretch goals:**  
- Add royalty calculation.  
- Support image uploads by integrating with a storage API (Pinata, NFT.Storage).  
- Display minted NFTs from all users using `getEvents` API.  
**Transition:** With the core app functional, move to practical exercises and extension tasks.

---

### Slide 6 – Practical Exercises & Marketplace Extension  
**Time:** Day 5, 13:30–15:00 (lab)  
**Talk track:**  
- "Now we turn our MVP into a marketplace. Exercise tasks include listing NFTs, buying from other users, and building admin dashboards."  
- "Focus areas:  
  1. `List NFT` flow – create a shared `Listing` object containing NFT ID, price, seller address.  
  2. `Purchase` flow – buyer presents `Coin<SUI>`, transfer payment to seller, NFT to buyer atomically (use PTB).  
  3. `Cancel listing` – require capability or seller match to remove listing, return NFT to owner."  
- "In Move, ensure purchase function checks price, prevents reentrancy, and emits event. Use capabilities to restrict listing creation to NFT owners."  
- "On the frontend, create pages:  
  - `My NFTs` view  
  - `Marketplace` view listing active listings  
  - `Admin` view (if implementing features like banning listings or adjusting fees)"  
- "For each transaction, show pending state, disable buttons until completed, surface transaction digest."  
**Exercise structure:**  
1. **Backend tasks:**  
   - Implement `list_nft`, `purchase`, `cancel` entry functions.  
   - Add Move unit tests for unauthorized listing and insufficient payment.  
   - Use `sui move test --coverage` to confirm new logic executed.  
2. **Frontend tasks:**  
   - Build listing management UI.  
   - Use `client.queryEvents` to fetch `Listed` events and populate marketplace list.  
   - Implement `buy` button using PTB bundling coin split + purchase call.  
   - Provide filters (price range, creator) using local state or server caching.  
3. **DevOps tasks:**  
   - Create `.env` handling for package IDs, RPC endpoints.  
   - Set up `npm run lint`, `npm run test`, `npm run build` pipelines.  
   - Document setup in `README.md` with screenshots or Loom videos.  
**Facilitator support:**  
- Offer debugging clinics for PTB errors (stale object reference, insufficient gas).  
- Provide sample GraphQL service to index events if participants want advanced features.  
**Transition:** Gather everyone for deployment and presentation prep.

---

### Slide 7 – Thank You / Demo Run  
**Time:** Day 5, 16:30–17:00  
**Talk track:**  
- "Congratulations on building a full-stack Sui dApp. Let’s showcase your work. Each team has 5 minutes to demo: user onboarding, mint flow, listing, purchase, and any bonus features."  
- "While teams present, note key design decisions and questions for feedback. After demos, we will discuss best practices and challenges encountered."  
- "Next module (Module 5) explores advanced features, scaling strategies, and production hardening—bring your project; we will extend it further."  
**Closing:**  
- Share evaluation rubric (architecture clarity, code quality, UX polish).  
- Encourage teams to publish their repos, write blog posts, or record demo videos.  
- Collect feedback via form focusing on pacing, difficulty, and support required.  

---

## Extended Content & Appendices

### A. Backend Architecture Guide
- **Project structure:**  
  ```
  backend/
    Move.toml
    sources/
      nft.move
      market.move
      events.move
    scripts/
      publish.ts
      mint.ts
      list.ts
      buy.ts
  ```  
- **Scripts:** Use `@mysten/sui.js` to execute transactions from Node for CI or server workflows. Include retries, logging, and environment variable support.  
- **Testing:**  
  - `sui move test` for unit tests.  
  - `jest` or `vitest` for TypeScript unit tests hitting fullnode with mocked wallets.  
- **Security:** Validate inputs server-side if exposing REST APIs. Use capability gating and avoid storing private keys on servers—favour `sui-kms` or HSMs if server signing is required.

### B. Frontend Architecture Patterns
- **State management:**  
  - Use React Query or SWR for data fetching + caching.  
  - Store package IDs and network config in context.  
- **UI/UX:**  
  - Provide clear network indicators, wallet status, and gas fee estimates.  
  - On transaction submission, show progress indicator (pending → success/failure).  
  - Use skeleton loaders for NFT galleries to handle RPC latency.  
- **Error handling:**  
  - Wrap PTB calls in try/catch, show human-readable messages.  
  - Inspect `result.effects.status` to confirm success.  
- **Accessibility:** Add keyboard navigation for ConnectButton, form inputs, and ensure color contrast meets WCAG guidelines.

### C. Deployment Checklist
- Deploy Move package to Sui testnet:  
  1. Update `Move.toml` published address alias.  
  2. `sui client publish --gas-budget 1000000`.  
  3. Record package ID, update frontend `.env`.  
- Deploy frontend:  
  - Optional Vercel/Netlify deployment with environment variables (`NEXT_PUBLIC_SUI_NETWORK`, `NEXT_PUBLIC_PACKAGE_ID`).  
  - Configure CORS if backend API is used.  
- Monitoring:  
  - Set up Sentry or LogRocket for frontend error monitoring.  
  - Use Sui Explorer API or custom indexer to monitor transactions and events.  
- CI/CD:  
  - GitHub Actions workflow running `sui move build`, `sui move test`, `npm test`, `npm run build`.  
  - Deploy preview environments per pull request.

### D. PTB Patterns for dApps
- **Client-side PTB:** Use wallet to sign and execute; suitable for quick prototypes.  
- **Server-assisted PTB:** Backend constructs PTB, sends to client for signing; ensures business rules enforced server-side.  
- **Multiplayer PTB:** Combine contributions from multiple users (e.g., both buyer and seller). Use capabilities and shared objects to synchronize.  
- **Gas management:** Provide gas coin split commands, allow users to select which coin to spend, display estimated gas using `client.getReferenceGasPrice()`.  
- **Error handling:** Inspect `effects.status.error` to present meaningful feedback (e.g., insufficient balance, capability missing).

### E. Wallet UX Best Practices
- Offer wallet selection modal with logos and descriptions.  
- Handle network mismatch gracefully: show banner prompting switch or auto-switch with consent.  
- Notify users when they leave the site while a signature is pending.  
- Provide transaction history view by querying `client.queryTransactions` for the user address.  
- For mobile, integrate WalletConnect-compatible connectors and ensure UI components are responsive.

### F. Observability and Analytics
- Log PTB submissions and completions (without sensitive data).  
- Track key metrics: number of mints, listings, purchases, transaction success rate, average gas consumption.  
- Integrate analytics (Amplitude, Mixpanel) to understand user flow drop-offs.  
- Set up alerts for failed transactions or network outages using RPC status checks.

### G. Troubleshooting Guide
- **Wallet not detected:** Ensure `@mysten/wallet-standard` is installed and check browser compatibility.  
- **PTB fails with stale object ID:** Re-fetch object reference before transaction; avoid caching object data across sessions.  
- **RPC rate limits:** Implement exponential backoff, consider switching to dedicated node provider.  
- **Move publish fails:** Check gas budget, ensure address alias matches active signer, and confirm dependencies resolved.  
- **Image previews broken:** Validate URLs, use fallback image, or integrate IPFS gateway.  
- **Event subscription times out:** Keep WebSocket alive, handle reconnections gracefully.  

### H. Demo Rubric (for instructors)
- **Architecture clarity (30%)** – clear explanation of on-chain/off-chain components, diagrams provided.  
- **Functionality (25%)** – minting, listing, purchasing flows work end-to-end.  
- **Code quality (20%)** – modular code, tests, error handling, environment configs.  
- **UX polish (15%)** – intuitive wallet flows, responsive design, meaningful feedback.  
- **Innovation (10%)** – unique features (royalties, analytics, multi-wallet support) or creative PTB usage.

> **Reminder:** Encourage teams to document their dApp journey in a README or blog post. Reflection consolidates learning and showcases expertise for future collaborators or employers.

