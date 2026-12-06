# CoFound — AI teammates for startup planning

CoFound turns a rough business idea into a plan a founder can check. Four AI agents work on it in a fixed order — **Market Research → Business Plan → Financial Projections**, coordinated by a **Project Manager** agent — and the founder approves each stage before the next one may start. Every claim shows a **source or a "Model estimate" label** and a **confidence level with a reason**. Numbers are in **PKR**, and the finished report downloads as **PDF or Word**.

CS3014 Applied HCI · Phase 4 (high-fidelity design and working application) · FAST-NUCES Faisalabad, Fall 2026.

| | |
|---|---|
| Figma design file | https://www.figma.com/design/1jF6HKEY5xqmPONDcW3s7K |
| Figma prototype | https://www.figma.com/proto/1jF6HKEY5xqmPONDcW3s7K/CoFound?node-id=2-425&starting-point-node-id=2%3A425 (flows: Onboarding, T1, T2, T3, T3b) |
| Desktop app (Windows) | **[Download from Releases](https://github.com/Tahir0763/Cofound/releases/latest)** — `CoFound-Setup-1.0.0.exe` (installer) or `CoFound-1.0.0-portable.exe` |
| Web version | runs from this repository (`npm run build` then `npm start`), or deploy with `render.yaml` |
| Test login | `demo@cofound.app` / `Demo2026` (created when `SEED_DEMO=true`) — or just click **Continue** and use it without an account |

---

## Run it locally (5 minutes)

**Needs:** Node.js **22.13 or newer** (uses the built-in `node:sqlite`, so there is nothing native to compile) and Git.

```bash
git clone <this repo>
cd cofound
npm run setup                     # installs root, server and client packages
cp server/.env.example server/.env
```

Open `server/.env` and set:

| Variable | What to put |
|---|---|
| `GEMINI_API_KEY` | Your key from <https://aistudio.google.com/apikey>. **Leave empty to run in demo mode** — the agents then return realistic sample results, clearly labelled "Demo data". |
| `JWT_SECRET` | Any long random string: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `SEED_DEMO` | `true` creates the demo account above with three sample plans. |

Then either:

```bash
npm run dev       # API on :8787 + Vite dev server on http://localhost:5173 (hot reload)
```

or the production way (one server, one port):

```bash
npm run build     # builds the React app into client/dist
npm start         # serves API + app on http://localhost:8787
```

Open the URL, press **Continue**, take the 4-step tour (or skip it) and press **New Plan**.

> **Demo tip:** an idea containing `[test-error]` makes the Market Research Agent fail once in demo mode, so you can show the agent-error state and **Try again**.

### Tests

```bash
npm test                                   # unit tests: 12-month finance model + idea-relevance check
cd server && AI_MOCK=true MOCK_STEP_MS=30 PORT=8799 DB_PATH=:memory: npm start   # terminal 1
cd server && npm run e2e                                                         # terminal 2: 37 API checks
npm run screenshots                        # drives every screen and state in Edge, saves docs/screenshots
```

The end-to-end suite checks both approval gates on the server, validation messages, the disagreement flow, PDF/Word export, sign-up / sign-in / sign-out, soft delete with undo, and the agent error and retry path.

---

## Desktop app (Windows)

CoFound ships as a real desktop app (Electron 45), as planned in Phase 1: a native window with its own built-in server and SQLite database, so it needs no browser, terminal or internet connection except for the AI calls.

- **Install:** run `CoFound-Setup-1.0.0.exe` (choose the folder, creates a desktop shortcut) — or just double-click `CoFound-1.0.0-portable.exe`. Windows SmartScreen may warn because the app is not code-signed: choose **More info → Run anyway**.
- **Gemini key:** the yellow *Demo mode* bar → **Connect Gemini**, or menu **AI → Set Gemini API key…**, or **Settings and Help → AI connection**. Get a free key at <https://aistudio.google.com/apikey>. The key is encrypted with Windows protected storage (Electron `safeStorage`) and never shown in the app. Without a key the app runs in demo mode.
- **Data:** plans live in `%APPDATA%\CoFound\cofound.db` (menu **Help → Open data folder**). Downloads go straight to your Downloads folder with a Windows notification.
- **Run from source:** `npm run desktop` · **Build the .exe files:** `npm run desktop:dist` → `desktop/release/`.
- **Smoke test:** `node scripts/desktop-smoke.mjs desktop/release/win-unpacked/CoFound.exe`.

The installer is about 130 MB, so it is published as a **GitHub Release** asset rather than committed to the repository.

## Deploy the web version (free) on Render

1. Push this repository to GitHub (public, or share it with the instructor).
2. On <https://render.com>: **New → Blueprint →** pick the repo. `render.yaml` sets everything up.
3. In the service's **Environment** tab paste `GEMINI_API_KEY`. `JWT_SECRET` is generated for you.
4. Open the `…onrender.com` URL. The free plan sleeps after 15 minutes idle (first load ~30 s) and its disk is temporary, so the demo account is re-created on each restart.

Never commit `server/.env`: it is in `.gitignore`.

---

## What is inside

```
cofound/
├── client/                 React 19 + TypeScript + Vite
│   └── src/
│       ├── screens/        S-01 … S-14 (one file per screen, same IDs as the Phase 2 sitemap)
│       ├── office/         PixiJS Team Floor (four animated desks)
│       ├── ui/             design-system components (Button, Field, Dialog, Toast, chips, chart …)
│       ├── styles/         tokens.css (colours, type, spacing) + app.css
│       ├── state/          session bootstrap, toasts with Undo, live plan polling, offline detection
│       └── lab/            style guide and the "B" design alternatives used in the report
├── server/                 Node + Express 5 + TypeScript (run with tsx)
│   └── src/
│       ├── agents/         gemini.ts (Gemini client), agents.ts (prompts + JSON schemas),
│       │                   mock.ts (demo mode), pipeline.ts (workflow + approval gates)
│       ├── finance/        deterministic 12-month projection (unit-tested)
│       ├── export/         PDF (pdfkit) and Word (docx) report builders
│       ├── routes/         auth, plans, account
│       ├── validation.ts   zod schemas — the same rules and messages as the UI
│       └── db.ts           SQLite schema (node:sqlite)
├── desktop/                Electron app: main.cjs (window, built-in server, encrypted key, downloads),
│                           prepare.mjs (bundles server + client), electron-builder config
├── scripts/                browser walkthrough, desktop smoke test, Figma build helpers
└── docs/                   screenshots and Figma build script
```

### How the agents work

1. **Market Research Agent** calls Gemini with **Google Search grounding**. The pages Gemini actually used become numbered sources; a second, structured call turns the research into claims that may only cite those sources. A claim without a real source is shown as **Model estimate** and can never be marked High confidence.
2. **Approval gate 1** — the server refuses to start the Business Plan Agent until the founder approves (FR-07). The founder can add a note for the next agent or request a revision.
3. **Business Plan Agent** writes the value proposition, at least two priced offerings and a 3-month go-to-market plan.
4. **Approval gate 2** — the server blocks Financial Projections until approval (FR-09).
5. **Financial Projections Agent** estimates *assumptions* only (unit cost, orders per week, rent, salaries …). CoFound computes the 12-month projection, break-even and funding need itself, so the founder can change any number in the **Assumption Editor** and see the effect immediately.
6. **Project Manager Agent** compares the agents' prices. If they differ by 10% or more it raises a **disagreement** that the founder settles; then it writes the executive summary and assembles the report.

Gemini output is forced into JSON with a schema and then sanitised on the server. The model is configurable (`GEMINI_MODEL`); if it is busy (503), over quota (429) or withdrawn (404), CoFound switches to the next model in `GEMINI_FALLBACK_MODELS`, and any failure that remains is shown to the founder in plain words with **Try again**.

### Security and privacy

- The Gemini key lives only on the server (environment variable); the browser never sees it.
- Passwords are hashed with bcrypt; sessions are signed JWTs; signing out invalidates every token of the account.
- Every request body is validated on the server (zod). Approval gates are enforced on the server, not only in the UI.
- Sign-in is rate-limited (5 wrong attempts → paused for 5 minutes).
- Only the idea fields are sent to Gemini — never the founder's name, email or other plans — and only after the AI Consent screen.

---

## Design (theme v2) and Figma

Midnight navy sidebar, electric-indigo → violet gradient for primary actions, teal and amber accents; every text colour pair passes WCAG 2.2 AA (see `client/src/styles/tokens.css`).
The Figma file mirrors the app. To refresh it after changing the app, run the **CoFound Sync** plugin in Figma desktop: *Plugins → Development → Import plugin from manifest…* → `docs/figma/sync-plugin/manifest.json` → run. It recolours the 41 colour variables and replaces every screen frame with the latest screenshot from this repository.

## Results that match the idea

- In **demo mode** (no key) the agents return clearly labelled sample data chosen from 16 business types — useful for trying the interface, not for real planning.
- With a **Gemini key**, every prompt starts with the founder’s own idea, customers and city, and CoFound checks each answer actually mentions that idea; if it drifts, the agent is asked again automatically (`server/src/agents/agents.ts`, tested in `relevance.test.ts`).

## Who built what

| Member | Roll no. | Main work in Phase 4 |
|---|---|---|
| Muhammad Jawad ul Hassan (leader) | 24F-0815 | Front end (React screens, Team Floor), Figma prototype wiring, coordination |
| Tahir Hussain | 24F-0763 | Agent workflow and Gemini integration, back end, database, testing |
| Irza Batool | 24F-0701 | Design system and hi-fi screens in Figma, A/B alternatives and critique, report |

## Credits

- **Fonts:** Inter by Rasmus Andersson — SIL Open Font License, via Google Fonts / Fontsource.
- **Icons:** Lucide — ISC License.
- **2D rendering:** PixiJS — MIT License.
- **AI:** Google Gemini API (`@google/genai`).
- Generative-AI assistance (Claude) was used for code and documentation; see Section 1 of the Phase 4 report.

MIT License.
