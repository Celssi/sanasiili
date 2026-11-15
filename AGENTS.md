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
- Decks in `sanasiiliDecks`, one owner each (`owner` = email). Personal stats in `sanasiiliProgress/{email}/cards`.
- Parents (`lauri.mukkala.fi`, `henna.ahlqvist`) may manage Leevi's decks and read his stats. Mapping lives in `src/lib/family.ts` and `firestore.rules`; keep both in sync.
- Learner settings (sentence level) in `sanasiiliSettings/{email}`; the learner and their parents may edit them.
- Account roles (parent/child) live in `ACCOUNTS` in `src/lib/family.ts`; `isParent` in `firestore.rules` must match.
- Study materials in `sanasiiliMaterials` (owner, subject, title, summary, pieces). Only parents create, edit or delete them. Piece progress shares `sanasiiliProgress/{email}/cards` (direction `ab`).
- Materials: pages are read with `claude-opus-5-5` (`/api/materials/analyze`); questions and grading use `claude-sonnet-5-5`. Photos are never stored, only the text.
- Sentence mode calls Claude (`claude-sonnet-5-5`) from `src/app/api/apply/*`. Production uses the `AUTO_DM_ANTHROPIC_API_KEY` secret, shared with Pelikaveri.
- Allowed Google accounts: `lauri.mukkala.fi@gmail.com`, `henna.ahlqvist@gmail.com`, `leevi.mukkala@gmail.com`.
- Do not commit or push unless the user explicitly asks.
- Never commit secrets, `.env`, or credentials.
- After React/UI changes: run `npm run doctor`.
