# Strata DEX — Trading Terminal

React/Vite frontend for the Strata order book DEX on Solana devnet.

## Prerequisites

- Node 20+
- pnpm (recommended) or npm
- Phantom, Solflare, or Coinbase wallet with devnet enabled

## Quick Start

```bash
pnpm install
pnpm dev
```

Opens at `http://localhost:5173`. The frontend connects to:

| Service | Default URL |
|---|---|
| Solana RPC | `https://api.devnet.solana.com` |
| Strata backend | `http://localhost:8080` |

Set `VITE_API_BASE` to point at a different backend host:

```bash
VITE_API_BASE=https://api.devnet.example.com pnpm dev
```

## Architecture

```
src/
├── lib/
│   ├── constants.ts   — Program ID, market, mints, RPC endpoints, enums
│   ├── pdas.ts        — PDA derivation (UserAccount, Order, Market)
│   ├── ix.ts          — Instruction builders (placeOrder, deposit, etc.)
│   ├── serum.ts       — UserAccount & Order byte decoders
│   ├── types.ts       — WebSocket FeedMessage types
│   └── utils.ts       — Price/size formatting, atomic conversion
├── store/
│   └── index.ts       — Zustand stores (order book, wallet, fills)
├── hooks/
│   ├── useFeed.ts     — WebSocket /ws/feed connection + reconnect
│   └── useBalances.ts — SOL balance + UserAccount polling
├── components/
│   ├── SolanaProvider.tsx — Wallet adapter + RPC connection
│   ├── WalletButton.tsx   — Connect/disconnect + SOL balance
│   ├── OrderBook.tsx      — Live bids/asks with depth bars
│   ├── TradeForm.tsx      — Buy/sell, limit/market order placement
│   ├── MyBalances.tsx     — SOL/USDC balances, deposit/withdraw
│   ├── MyOrders.tsx       — Active orders from chain (getProgramAccounts)
│   ├── RecentFills.tsx    — Sliding window of Fill events
│   └── DepositModal.tsx   — Deposit/withdraw token modal
├── App.tsx
├── main.tsx
└── index.css
```

## Features

- **Wallet Connect** — Phantom, Solflare, Backpack via @solana/wallet-adapter
- **Live Order Book** — WebSocket feed, depth bars, mid price + spread
- **Order Placement** — Client-side ix build → sign → send (no backend POST)
- **Limit / Market Orders** — GTC and IOC order types
- **My Balances** — SOL wallet + UserAccount (available, locked, USDC)
- **My Orders** — Active orders from on-chain via getProgramAccounts
- **Deposit / Withdraw** — Token deposit into Strata vault, ATA auto-creation
- **Recent Fills** — Last 30 fills from live feed

## Notes

- Uses `@solana/web3.js` v1 (wallet adapter ecosystem has not migrated to v2)
- All numbers on the wire are atomic units — converted for display using 9-dec base + 6-dec quote
- Devnet test mints are controlled by the admin wallet — use the deposit flow with test SOL from airdrops
- The frontend does NOT run the backend services; point `VITE_API_BASE` at a running strata-server

## Build

```bash
pnpm build
# Output in dist/
```
