# Cook In — Submission Index

**Swiggy Food for Thought Challenge 2.0**

Cook In is the AI planning layer for India’s college students that decides *cook or order*, routes every missing ingredient into an Instamart basket through Swiggy's live MCP servers, and routes rushed sessions to Swiggy Food.

> Keep this repository private until Swiggy approves public sharing. Share the walkthrough video by unlisted link.

---

## Read this first

| # | Artefact | What it is |
|---|---|---|
| 1 | `_deck/Cook-In-Submission-5-Slides.pdf` | **The 5-slide competition PDF** (strictly within the 5-slide brief limit), generated from `_deck/submission-deck.html`. |
| 2 | `_deck/deck.html` | Extended 14-slide deep-dive appendix. |
| 3 | `BUSINESS_CASE.md` | The full argument: campus insight, solution, journey and stakeholders, student-cohort model with cannibalisation and sensitivity, risks, and a defined 6-week campus pilot. |
| 4 | `research/` | Google Form builder (`code.gs`), deploy guide (`DEPLOY-SURVEY.md`), pre-registered protocol (`protocol.md`), execution roadmap (`execution-plan.md`), video script (`VIDEO-SCRIPT.md`), honesty ledger (`honesty.md`), impact model (`model.mjs`) and analysis script (`analyze.mjs`). |
| 5 | `prototype/` + `server/` + `render.yaml` | The working product (React 19 + Express/SQLite + Gemini 3 Flash/Vision + live Swiggy MCP OAuth 2.1 PKCE), hosted live at `https://cookin-qkvs.onrender.com`. |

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
node research/model.mjs                                    # student cohort, cannibalisation, sensitivity
node research/analyze.mjs                                  # real CSVs (or .sample.csv fallback)
node research/analyze.mjs projected-responses.csv projected-diary.csv   # test 65-row synthetic fixture
```

## What is real & verified

- **Swiggy MCP (4 Builders Club Servers · 62 Tools):** dynamic client registration, OAuth 2.1 with PKCE S256, tokens sealed with AES-256-GCM across `/im` (16), `/food` (20), `/dineout` (11), and `/scenes` (15). Tool names resolve dynamically from live `tools/list`, with sanitized session tracing (`GET /swiggy/trace`). Unconnected accounts get HTTP 428 — zero mock transport anywhere in the codebase.
- **AI & Vision:** Live Gemini powers real-time `cook` vs `order` verdicts across dynamic `15m / 35m / 60m` & budget constraints, plus real fridge-photo ingredient detection (`POST /stock/scan`). Both local (`127.0.0.1:8787`) and hosted (`https://cookin-qkvs.onrender.com`) APIs verified live `200 OK` on `/stock/scan` (`8` detected ingredients via `gemini-3-flash-preview`), with two rotating keys, a Gemini model ladder, OpenRouter Vision/text failover (`openrouterConfigured: true`), and a deterministic heuristic fallback. `GET /health` reports `aiModel` and per-key cooldown live.
- **Backend:** Express + zod + `node:sqlite`, JWT with refresh rotation, bcrypt, rate limiting, persistent `/stock`, `/shopping`, `/plan`, and `/logs` backing the monthly receipt.
- **UI:** 22-scene Cook In design system with micro-interactions, real photo upload scan sheet, empty-state onboarding, and a 9:16 shareable savings card (`ShareCard`).
- **Demo data:** the receipt on the demo account (₹8,820 / 49 meals / 17.2 kg food / 117.6 kg CO₂) comes from **seeded demo meal logs**, not a real user. CO₂ uses 2.4 kg CO₂e per delivery avoided; food waste uses 0.35 kg per meal.

## What is not yet proven (action items before upload)

See `research/honesty.md` for full details:

1. **Live reads verified; cart write blocked by delivery zone:** OAuth is complete and `tools/list`, `get_addresses`, `search_products` (real SKUs and prices) and a live AI verdict all work against the connected account. `update_cart` returns Swiggy's own message — *"The selected address is not serviceable"* — because none of the account's saved addresses is inside an Instamart delivery zone. The UI states this explicitly instead of faking a cart. Add a serviceable address in Swiggy to complete `update_cart → view_cart → checkout`, then capture it in `research/live-trace.json`.

> Note: Swiggy rate-limits aggressively (HTTP 429). The client now surfaces that as an actionable message and caches tool discovery; leave ~60s between live runs during a demo.
2. **Primary campus survey collected (`n = 28`, Dec 3–18); 7-day diary (`n = 12`) remaining:** Two-wave campus fieldwork (`research/responses.csv`, `n = 25` non-family after excluding `3` family-home rows; `synthetic: false` in `research/findings.json`) is live: **82.6%** (`19/23`) face ≥1 weekly failure (`47.8%` `2+/wk`), weekly intent **PASSES `4/5` median** (`52.2%` ≥4), and raw 1-tap H4 (`6.3%`) vs `<₹100` cap (`37.5%`) drove the `<₹100 Gap Cap` UI added to `ForkScreen`. Next step is running the 7-day instrumented diary with the `2+` opted-in students (`diary.csv` not yet collected) and expanding PG/flat survey reach (`n ≥ 60`).
3. **Final video walkthrough:** Record 2:30–3:00 min following `research/VIDEO-SCRIPT.md` after OTP approval. Name the MCP call behind each step and state plainly what is live vs blocked.

## Repository

```
_deck/          5-slide competition PDF + HTML + 14-slide appendix + screenshots
research/       survey form builder, deploy guide, execution plan, video script, protocol, analysis, model
prototype/      React 19 + TS + Vite client
server/         Express + TS API, Gemini 3 + live Swiggy MCP client
PRD.md ARCHITECTURE.md SCHEMA.md   product and system docs
```
