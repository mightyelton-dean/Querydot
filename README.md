# QueryDot

A working landing page + backend for **QueryDot**, an oversight console for AI agents. Built as a portfolio piece: single agent roster, live approval queue, action history, and a waitlist signup — all backed by a real Express API (JSON file storage, no external database required).

## What's included

- `server.js` — Express backend with the full API
- `public/` — frontend (HTML/CSS/vanilla JS), served as static files by the same server
- `public/logo.svg` — the QueryDot logo mark
- `data/` — JSON files acting as the datastore (agents, waitlist, action history)

## Run it locally

```bash
npm install
npm start
```

Then open **http://localhost:3000** in your browser.

To use a different port:

```bash
PORT=4000 npm start
```

## API endpoints

| Method | Route | What it does |
|---|---|---|
| GET | `/api/agents` | Returns the current agent roster |
| POST | `/api/agents/:id/approve` | Approves a pending action for an agent |
| POST | `/api/agents/:id/pause` | Pauses/resumes an agent |
| GET | `/api/history` | Returns the action log (most recent first) |
| POST | `/api/waitlist` | Adds an email to the waitlist (`{ "email": "...", "plan": "team" }`) |
| GET | `/api/waitlist/count` | Returns the current waitlist count |

## What actually works right now

- The hero roster is live data from `/api/agents`, not hardcoded markup — approving or pausing an agent updates its status dot and the action history in real time.
- The waitlist form on the page posts to `/api/waitlist` and validates the email server-side; duplicate emails are handled gracefully.
- Action history persists to `data/history.json`, so it survives a server restart.

## What's stubbed (by design, for a portfolio demo)

- Agents don't actually connect to real external services — the roster is seed data you approve/pause to see the flow work.
- Storage is flat JSON files, not a database. Swapping in Postgres/SQLite later means replacing the `readJSON`/`writeJSON` helpers in `server.js` — the route logic stays the same.
- No auth — anyone hitting the API can approve/pause. Add a session or API-key check before deploying publicly.

## Deploying

Any Node host works (Render, Railway, Fly.io, a VPS). Set the `PORT` environment variable if the platform requires it — the server already reads `process.env.PORT`.
