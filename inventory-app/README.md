## Realtime Inventory Pulse

This Next.js application streams simulated warehouse telemetry to provide morning and nightly visibility into inventory flows.

### Features

- Server-sent events feed for live morning/nightly checkpoints
- Snapshot history timeline with fill-rate, variance, and alerts
- Tailwind CSS 4 styling with shift-based theming

### Local Development

```bash
npm install
npm run dev
```

### Production Build

```bash
npm run build
npm start
```

### Deployment

Deploy directly to Vercel:

```bash
vercel deploy --prod --yes --token "$VERCEL_TOKEN" --name agentic-644ade90
```
