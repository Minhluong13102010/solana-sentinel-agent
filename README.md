# Solana Sentinel Agent

**Live Demo:** [https://solana-sentinel-agent.vercel.app](https://solana-sentinel-agent.vercel.app)

An autonomous capital management and programmable risk guardrail dashboard for on-chain AI agents on Solana, featuring MultiHopper stealth routing and OOBE Protocol runtime compliance.

## Screenshots

| Desktop Overview | MultiHopper Routing | Mobile View |
| :---: | :---: | :---: |
| ![Desktop Overview](./public/screenshots/desktop_overview.png) | ![MultiHopper Routing](./public/screenshots/multihopper_routing.png) | ![Mobile View](./public/screenshots/mobile_view.png) |

## Overview & Architecture

Autonomous capital agents often face a critical problem: without hard runtime guardrails, an agent with signing keys can drain its treasury through high-slippage trades, unvetted contracts, or rapid loop errors. 

Solana Sentinel Agent solves this by decoupling agent autonomy from absolute fund access. It provides:
1. **Dynamic Risk Mandates:** Hard boundaries enforced pre-transaction (Daily Drawdown Velocity, Max Single Transaction Cap, and Protocol Whitelisting).
2. **MultiHopper Smart Routing:** Built-in support for programmable, multi-hop non-custodial asset routing to disperse funds across operational sub-agents and treasury reserves with TRM compliance screening.
3. **Fail-Safe Circuit Breaker:** Instant manual or anomaly-driven freeze mechanism that halts pending routes and redirects liquidity back to a secure cold wallet.

## Tech Stack

- **Runtime & Backend:** Node.js, Express, Solana Mainnet JSON-RPC (`https://api.mainnet-beta.solana.com`), Jupiter / DexScreener Price Feeds
- **Frontend:** Vanilla JS & Tailwind CSS with dark-slate fintech design
- **Deployment:** Vercel Serverless (`@vercel/node`)
- **Protocols Supported:** OOBE Protocol Runtime, MultiHopper Routing SDK, Jupiter DEX, Kamino Finance

## Quickstart

```bash
# Navigate to the app directory
cd app

# Install dependencies
npm install

# Start the application
npm start
```

Visit `http://localhost:3001` in your browser.

## Core Features Implemented

- **Real Data Token Feeds:** Live token price feeds (SOL, USDC, JUP, PYTH) from Jupiter and DexScreener public APIs with 45s in-memory caching and automatic USD portfolio valuation.
- **Solana Mainnet RPC Connection:** Real-time block and slot tracking (`api.mainnet-beta.solana.com`) with sub-second polling.
- **Live Solana Wallet Inspector:** Enter any Solana public address (e.g. `5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1`) to query real on-chain SOL balance and calculate live USD valuation with a 1-click toggle between Simulated Vault and Live Mainnet inspection modes.
- **Treasury Overview:** Real-time asset inventory tracking SOL, USDC, JUP, and PYTH with 24-hour PnL metrics.
- **Interactive MultiHopper Dispatcher:** Test 2-to-4 hop non-custodial asset routing with simulated TRM anti-AML risk scoring.
- **Enforced Guardrails:** Sliding caps on daily spending and single transaction thresholds. Attempting to execute transactions above these caps returns an immediate protocol rejection error.
- **Audit Log:** Chronological trace of every executed route, including transaction signatures, live block height / slot, and protocol identifiers.
