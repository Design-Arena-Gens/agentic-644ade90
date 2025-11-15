# Realtime Inventory Pulse

Control-tower dashboard that streams morning and nightly warehouse inventory checkpoints with live variance tracking.

The production-ready Next.js app lives inside the `inventory-app` directory.

## Quickstart

```bash
cd inventory-app
npm install
npm run dev
```

The dashboard will be available at [http://localhost:3000](http://localhost:3000).

## Deploying

This project is optimized for Vercel. Run the following from the repository root when you are ready to ship:

```bash
cd inventory-app
npm run build
vercel deploy --prod --yes --token "$VERCEL_TOKEN" --name agentic-644ade90
```

## Tech Stack

- Next.js 16 (App Router, React 19)
- Tailwind CSS 4
- Server-sent events for live inventory pulses
- TypeScript with strict settings
