# SPAWN TYCOONS

A browser-based multiplayer 3D island game built with Node.js, Express, Socket.IO and Three.js.

## Run locally

1. Install Node.js 20 or newer.
2. In this folder, run `npm install`.
3. Copy `.env.example` to `.env` and set private values for `OWNER_USERNAME`, `OWNER_PASSWORD`, and `ADMIN_PANEL_PIN`.
4. Run `npm start`.
5. Open `http://localhost:3000`.

## Deploy

Deploy as a Node.js web service (not a static site). Build command: `npm install`. Start command: `npm start`. Use Node.js 20 or newer. Configure `OWNER_USERNAME`, `OWNER_PASSWORD`, and `ADMIN_PANEL_PIN` as private environment variables in the hosting provider. Do not commit `.env` or share secrets.

The app uses SQLite (`spawn-tycoons.db` by default). Production hosting must provide a persistent disk/volume and set `DB_FILE` to a path on that volume, otherwise player accounts and progress may be lost when the service restarts or redeploys. The server also needs WebSocket support for multiplayer.
