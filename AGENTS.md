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
- Anyone can sign in with Google and registers as parent or child (`sanasiiliAccounts/{email}`). A child names up to two parents; each link (`sanasiiliLinks/{child}__{parent}`) counts only after that parent approves it. `firestore.rules` grants parents access through approved links.
- Learner settings (sentence level) in `sanasiiliSettings/{email}`; the learner and their parents may edit them.
- Study materials in `sanasiiliMaterials` (owner, subject, title, summary, pieces). Only parents create, edit or delete them. Piece progress shares `sanasiiliProgress/{email}/cards` (direction `ab`).
- Materials: pages are read with `gemini-4-argon` (`/api/materials/analyze`); questions and grading use `gemini-3.8-flash`. Photos are never stored, only the text.
- Gemini routes accept only registered accounts (`registeredUser` in `src/lib/server/auth.ts`); page analysis needs the parent role and is capped at 20 calls per parent per day (`sanasiiliGeminiUsage`).
- Game layer: day counters in `sanasiiliActivity/{email}/days/{YYYY-MM-DD}` and records (best known count, badges) in `sanasiiliActivity/{email}`; only the learner writes them. Logic lives in `src/lib/gamification.ts`. No leaderboards, currencies or streak-loss messages.
- Parents see a weekly report per child (`ChildReport`) and send cheers (`sanasiiliCheers`, only to approved children; the child may only mark them read).
- Sentence mode calls Gemini (`gemini-3.8-flash`) from `src/app/api/apply/*`. Vertex AI uses the Cloud Run service account in project `celssi`, location `eu`.
- Do not commit or push unless the user explicitly asks.
- Never commit secrets, `.env`, or credentials.
- After React/UI changes: run `npm run doctor`.
