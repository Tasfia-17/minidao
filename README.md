<div align="center">
  <img src="logo.svg" width="120" alt="MiniDAO Yield Logo" />
  <h1>MiniDAO Yield</h1>
  <p>Your group's idle USDC, put to work. Trustlessly.</p>
  <p>
    <img src="https://img.shields.io/badge/Track-Open%20%2F%20AI%20%C3%97%20Earn-4CAF50?style=flat-square" />
    <img src="https://img.shields.io/badge/Built%20with-LI.FI%20Earn%20API-1565C0?style=flat-square" />
    <img src="https://img.shields.io/badge/Chain-Base-6A1B9A?style=flat-square" />
    <img src="https://img.shields.io/badge/Hackathon-DeFi%20Mullet%20%231-E65100?style=flat-square" />
  </p>
</div>

---

## The Problem

Every crypto group chat eventually has this conversation: "We should pool our USDC and earn yield." Then silence. Because someone has to hold the keys. And that person becomes a target, a liability, and a single point of failure.

There are 21,362 DAOs controlling $22.8 billion in assets. The median protocol puts only 7 percent of that into income-bearing positions. That is a $5.6 billion opportunity cost, and most of those DAOs do not have a treasury team. They have a Telegram group.

MiniDAO Yield removes the keyholder. Your group votes in Telegram. When the vote closes, LI.FI Composer executes the deposit in a single trustless transaction. No admin. No custody. No rug risk.

---

## Architecture

<img src="architecture.svg" alt="System Architecture" width="100%" />

---

## Demo Flow

<img src="flow.svg" alt="Demo Flow" width="100%" />

---

## How It Works

The bot has two layers working together.

The first layer is the Telegram bot built with Telegraf.js. It handles the group chat experience: accepting the /pool command, fetching the top three USDC vaults from the LI.FI Earn Data API, presenting them as inline vote buttons, tallying votes over a configurable window, and then triggering the deposit when voting closes.

The second layer is a Telegram Mini App built with React and Vite. It opens inside Telegram when users tap the dashboard button. It shows a live APY leaderboard pulled directly from the LI.FI Earn API, a visual vote progress bar, the current pool balance, estimated weekly earnings, and an execute button that calls the bot's REST API.

The deposit itself goes through LI.FI Composer. The bot calls GET /v1/quote on li.quest with the vault contract address as the toToken parameter. Composer builds a transaction that handles USDC approval, any necessary bridging, and the vault deposit all in one atomic transaction. The pool wallet signs and sends it via ethers.js on Base.

---

## LI.FI Integration

This project uses both layers of the LI.FI Earn stack.

The Earn Data API at earn.li.fi is used for vault discovery. The bot calls GET /v1/earn/vaults with filters for chainId 8453 (Base), asset USDC, minimum TVL of one million dollars, and sorted by APY. It also calls GET /v1/earn/portfolio to show live position balances in the status command and Mini App dashboard.

The Composer API at li.quest is used for execution. The vault contract address becomes the toToken in the quote request. Composer handles the full execution path including token approval, any cross-chain routing, and the vault deposit in a single transaction. The approvalAddress comes from the estimate field in the quote response.

---

## Project Structure

```
minidao-yield/          Bot and API server
  src/
    index.ts            Telegraf bot, all commands, vote logic
    lifi.ts             LI.FI Earn API and Composer calls
    wallet.ts           ethers.js pool wallet and deposit execution
    api.ts              Express REST API for the Mini App
    state.ts            Shared in-memory state
    types.ts            TypeScript interfaces

minidao-webapp/         Telegram Mini App frontend
  src/
    App.tsx             Full Mini App UI (single file)
    main.tsx            React entry point
  index.html            Telegram WebApp script included
```

---

## Quick Start

Get your keys first. You need a Telegram bot token from @BotFather, a LI.FI API key from portal.li.fi, and a fresh wallet private key with some USDC and ETH on Base for gas.

```bash
cd minidao-yield
cp .env.example .env
```

Fill in the five values in .env then run:

```bash
npm install
npm run dev
```

For the Mini App, deploy it to Vercel so Telegram can load it over HTTPS:

```bash
cd minidao-webapp
npm install
npx vercel --prod
```

Copy the Vercel URL into MINI_APP_URL in your .env file.

---

## Environment Variables

```
TELEGRAM_BOT_TOKEN       From @BotFather
LIFI_API_KEY             From portal.li.fi
POOL_WALLET_PRIVATE_KEY  Fresh EOA private key
RPC_URL                  Base RPC, e.g. https://base.publicnode.com
VOTE_DURATION_SECONDS    60 for demo, 300 for real use
MINI_APP_URL             Your Vercel deployment URL
```

---

## Bot Commands

```
/start          Welcome message with dashboard button
/pool 500       Start a yield vote for 500 USDC
/status         Pool balance and active position
/app            Open the visual Mini App dashboard
```

---

## Tech Stack

Telegraf.js handles the Telegram bot layer with full TypeScript support and inline keyboard voting. ethers.js v6 manages the pool wallet, USDC approval, and transaction signing. The LI.FI Earn Data API provides live vault discovery and portfolio tracking with no authentication required. LI.FI Composer builds the deposit transaction, handling swap, bridge, and deposit in a single atomic call. The Mini App is React with Vite, styled entirely with inline styles so there are no CSS dependencies. Express provides the REST API bridge between the Mini App and the bot state.

---

## Why Blockchain

The blockchain use here is genuine. A shared bank account or Venmo group requires trusting one person with admin access. A multisig requires everyone to install a wallet and understand gas. MiniDAO Yield uses a server-side pool wallet for the hackathon demo, but the architecture maps directly to a Gnosis Safe integration where no single person can move funds without group consensus. The vote is the governance layer. Composer is the execution layer. The vault is the yield layer. None of these require users to understand any of it.

---

## Distribution

Day one users are crypto-native Telegram groups who already discuss yield but have no coordination tool. The viral mechanic is built in: when a deposit executes, the bot posts the transaction receipt and a dashboard link in the group chat. Other members see it, share it, and start their own pools. The DAO treasury angle is the B2B path: small DAOs with idle stablecoins and no treasury team can use this as a lightweight yield tool without a full Gnosis Safe setup.

---

## Built for DeFi Mullet Hackathon 1

This project was built during the DeFi Mullet Hackathon by LI.FI. The name says it all: clean and simple in the front, full DeFi infrastructure in the back. Users see a vote and a button. LI.FI Composer handles 20 plus protocols, 60 plus chains, and multi-step execution behind the scenes.
