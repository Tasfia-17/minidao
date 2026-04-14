<div align="center">
  <img src="public/logo.svg" width="120" alt="MiniDAO Yield Logo" />
  <h1>MiniDAO Yield - Mini App</h1>
  <p>The Telegram Mini App frontend for MiniDAO Yield</p>
  <p>
    <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square" />
    <img src="https://img.shields.io/badge/Vite-5-646CFF?style=flat-square" />
    <img src="https://img.shields.io/badge/Telegram-Mini%20App-2CA5E0?style=flat-square" />
    <img src="https://img.shields.io/badge/LI.FI-Earn%20API-4CAF50?style=flat-square" />
  </p>
</div>

---

## What This Is

This is the visual dashboard that opens inside Telegram when users tap the dashboard button in the MiniDAO Yield bot. It is a Telegram Mini App, which means it runs as a full React web app embedded natively inside the Telegram client with no separate download or install required.

The bot repo lives at github.com/Tasfia-17/minidao. This repo is the frontend layer only.

---

## What It Shows

The dashboard has two tabs.

The Pool tab shows the current pool balance, the active vault position with estimated weekly earnings, and the live vote if one is in progress. The vote section shows each vault option with a progress bar, the current vote count, and a button to cast or change your vote. When voting closes, an execute button appears that calls the bot API to fire the Composer deposit transaction.

The Vaults tab shows the top five USDC vaults on Base pulled live from the LI.FI Earn Data API. Each card shows the vault name, protocol, current APY, 30-day average APY, and TVL. The data refreshes every 15 seconds.

---

## Architecture

<img src="public/architecture.svg" alt="System Architecture" width="100%" />

---

## How It Connects to the Bot

The Mini App talks to the bot's Express REST API running on port 3001.

GET /pool/:chatId returns the current pool state including balance, active vault, and vote session. POST /vote records a vote from the Mini App. POST /execute triggers the Composer deposit when the vote has closed.

The chatId is passed as a URL query parameter when Telegram opens the Mini App. The userId comes from Telegram's WebApp.initDataUnsafe object, which is injected by the Telegram client automatically.

---

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

The Mini App will open at localhost:5173. To test it properly inside Telegram, you need to deploy it to a public HTTPS URL first.

---

## Deployment

Deploy to Vercel with one command:

```bash
npx vercel --prod
```

Copy the deployment URL and set it as MINI_APP_URL in the bot's .env file. Then in BotFather, use the /newapp command to register the Mini App and point it to your Vercel URL.

---

## Environment Variables

```
VITE_BOT_API_URL    URL of the bot's REST API, e.g. https://your-bot.railway.app
```

For local development this defaults to http://localhost:3001.

---

## Tech Decisions

React with Vite was chosen for fast build times and minimal config. All styles are inline so there are no CSS files to manage. The Telegram WebApp SDK is loaded via a script tag in index.html rather than an npm package so it always uses the latest version from Telegram's CDN. The LI.FI Earn API is called directly from the browser since it requires no authentication, which avoids an unnecessary proxy hop through the bot server.

---

## Part of DeFi Mullet Hackathon 1

This Mini App is the frontend layer of MiniDAO Yield, built for the DeFi Mullet Hackathon by LI.FI. The full project uses LI.FI Earn Data API for vault discovery and LI.FI Composer for one-click cross-chain deposits.
