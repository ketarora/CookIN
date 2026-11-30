# Cook In — Submission Index

**Swiggy Food for Thought Challenge 2.0**

Cook In is the AI planning layer for India’s college students that decides *cook or order*, routes every missing ingredient into an Instamart basket through Swiggy's live MCP servers, and routes rushed sessions to Swiggy Food.

---

## Read this first

| # | Artefact | What it is |
|---|---|---|
| 1 | `_deck/Cook-In-Submission-5-Slides.pdf` | **The 5-slide competition PDF** (strictly within the 5-slide brief limit), generated from `_deck/submission-deck.html`. |
| 2 | `_deck/deck.html` | Extended 14-slide deep-dive appendix. |
| 3 | `BUSINESS_CASE.md` | The full financial model (`₹12.2 Cr/yr` base contribution swing, `4.9 mo` payback), sources cited. |
| 4 | `research/` | Campus Google Form deploy guide (`DEPLOY-SURVEY.md`), pre-registered protocol (`protocol.md`), execution roadmap (`execution-plan.md`), video script (`VIDEO-SCRIPT.md`), honesty ledger (`honesty.md`), and analysis scripts (`analyze.mjs`, `model.mjs`). |
| 5 | `prototype/` + `server/` | The working product (React 19 + Express/SQLite + Gemini 3 Flash/Vision + live Swiggy MCP OAuth 2.1 PKCE). |

## Run the prototype

```bash
# terminal 1 — API (Gemini 3 + OpenRouter failover + live Swiggy MCP)
cd server && npx tsx src/index.ts        # http://127.0.0.1:8787

# terminal 2 — the UI
cd prototype && npx vite --host 127.0.0.1 --port 4321
```

Open `http://127.0.0.1:4321`. The app bootstraps a demo account automatically. Deep-link any screen with `#home`, `#fork`, `#cart`, `#receipt`, `#recipe`, `#stocklist`, `#track`.

## Reproduce the numbers

```bash
node research/model.mjs                                    # impact model on slide 04
node research/analyze.mjs                                  # real CSVs (or .sample.csv fallback)
node research/analyze.mjs projected-responses.csv projected-diary.csv   # test 65-row fixture
```

## What is real & verified

- **Swiggy MCP (4 Builders Club Servers · 62 Tools):** dynamic client registration, OAuth 2.1 with PKCE S256, tokens sealed with AES-256-GCM across `/im` (16), `/food` (20), `/dineout` (11), and `/scenes` (15). Tool names resolve dynamically from live `tools/list`, with sanitized session tracing (`GET /swiggy/trace`). Unconnected accounts get HTTP 428 — zero mock transport anywhere in the codebase.
- **AI & Vision:** Live Gemini powers real-time `cook` vs `order` verdicts across dynamic `15m / 35m / 60m` & budget constraints, plus real fridge-photo ingredient detection (`POST /stock/scan`). Two API keys rotate per request when one hits its free-tier quota, and a model ladder (`gemini-3-flash-preview` → `gemini-flash-lite-latest` → `gemini-3.5-flash-lite`) sits behind it, then cross-provider OpenRouter, then a deterministic heuristic. `GET /health` reports the model that actually answered (`aiModel`) and per-key cooldown, so the AI claim is checkable rather than asserted.
- **Backend:** Express + zod + `node:sqlite`, JWT with refresh rotation, bcrypt, rate limiting, persistent meal logs (`POST /logs`) backing the monthly receipt.
- **UI:** 22-scene Cook In design system with micro-interactions, real photo upload scan sheet, empty-state onboarding, and a 9:16 shareable savings card (`ShareCard`).

## What is not yet proven (action items before upload)

See `research/honesty.md` for full details:

1. **Live reads verified; cart write blocked by delivery zone:** OAuth is complete and `tools/list` (17 tools), `get_addresses`, `search_products` (real SKUs and prices) and a live AI verdict all work against the connected account. `update_cart` returns Swiggy's own message — *"The selected address is not serviceable"* — because none of the account's saved addresses is inside an Instamart delivery zone. The UI states this explicitly instead of faking a cart. Add a serviceable address in Swiggy to complete `update_cart → view_cart → checkout`, then capture it in `research/live-trace.json`.

> Note: Swiggy rate-limits aggressively (HTTP 429). The client now surfaces that as an actionable message and caches tool discovery; leave ~60s between live runs during a demo.
2. **Primary campus fieldwork is ready to field:** `research/DEPLOY-SURVEY.md` has the copy-paste Google Form + 48-hour campus sprint playbook. `projected-responses.csv` and `findings.json` are explicitly flagged as **SYNTHETIC** fixtures until replaced with `research/responses.csv` and `research/diary.csv`.
3. **Final video walkthrough:** Record 2:30–3:00 min following `research/VIDEO-SCRIPT.md` after OTP approval.

## Repository

```
_deck/          5-slide competition PDF + HTML + 14-slide appendix + screenshots
research/       survey deploy guide, execution plan, video script, protocol, analysis, model
prototype/      React 19 + TS + Vite client
server/         Express + TS API, Gemini 3 + live Swiggy MCP client
PRD.md ARCHITECTURE.md SCHEMA.md RULES.md MEMORY.md   project source of truth
```
