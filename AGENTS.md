<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Sanasiili – agent rules

- Finnish UI copy; keep tone clear and practical.
- Stack: Next.js 16 (App Router), React 19, Chakra UI 3, Firebase Auth/Firestore.
- Cloud Run and Cloud Build in GCP project `celssi`, region `europe-north1`.
- Firebase project `sanasiili-celssi`. Firestore in `europe-north1`.
- Shared decks in `sanasiiliDecks`. Personal stats in `sanasiiliProgress/{email}/cards`.
- Allowed Google accounts: `lauri.mukkala.fi@gmail.com`, `henna.ahlqvist@gmail.com`, `leevi.mukkala@gmail.com`.
- Do not commit or push unless the user explicitly asks.
- Never commit secrets, `.env`, or credentials.
- After React/UI changes: run `npm run doctor`.
