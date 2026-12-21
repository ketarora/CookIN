<div align="center">
  <img src="assets/banner.svg" alt="Cook In — the planning layer that decides cook or order" width="100%">
</div>

<br>

<div align="center">

[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](prototype)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](server)
[![Express](https://img.shields.io/badge/Express-4-000000?style=flat-square&logo=express&logoColor=white)](server)
[![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?style=flat-square&logo=sqlite&logoColor=white)](server)
[![Gemini](https://img.shields.io/badge/Gemini-vision%20%2B%20reasoning-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)](server/src/services/ai.ts)
[![Swiggy MCP](https://img.shields.io/badge/Swiggy%20MCP-4%20servers%20%C2%B7%2062%20tools-FC5D4B?style=flat-square)](server/src/mcp)

**One verdict on what to eat tonight — priced against your pantry, your budget and your patience.**

[Live Prototype (`cookin-qkvs.onrender.com`)](https://cookin-qkvs.onrender.com) · [Walkthrough Video (Drive)](https://drive.google.com/file/d/1oBiYtItKEfqgzpWbSvxGeY7jOo0f125N/view?usp=sharing) · [5-Slide Pitch Deck (Drive)](https://drive.google.com/file/d/1HEO8kyinc-kahXB6YAb57mof48jT22Jj/view?usp=sharing) · [Submission PDF](_deck/Cook-In-Submission-5-Slides.pdf)

</div>

---

## The problem

Students do not lack recipes. They lack a **decision**.

Open any recipe app and you get a library. What you actually need at 8:40 pm, after a lab, with ₹200 and 35 minutes, is one sentence: *cook this, it costs ₹95, you already have 5 of the 7 things*. And when the answer is genuinely "order it", you want that said plainly too — not a feed of 4.7-star restaurants to scroll through while you get hungrier.

Cook In is that layer. It reads the pantry, decides **cook or order**, prices the gap against live Instamart SKUs, and then — this is the part most apps skip — records what actually happened, so next month's receipt can tell the truth about the money you kept.

|  |  |
|---|---|
| **4 servers · 62 tools** | Swiggy MCP discovered at runtime — no mock transport anywhere |
| **4 / 5 intent in target segment** | real **`n = 108`** survey (`n = 99` hostel/PG; **54.1% ≥4** & **4/5** median among `n = 39` kitchen-access students; **75.3%** hit weekly dilemma) |
| **7× basket lift (`<₹100` cap)** | blind 1-tap fails at `4.4%` (`4/90`), jumping to **`31.1%`** overall & **`46.9%`** in kitchen-access (`15/32`) under `<₹100` cap |
| **+₹3.00 a cooked night** | base-case contribution, counted only on nights that would otherwise be skipped (`22%` break-even) |

---

## What it looks like

<table>
<tr>
<td align="center" width="33%"><img src="assets/screens/onboarding.png" width="250" alt="Onboarding — scan what you have"><br><sub><b>Onboarding</b><br>Three distinct layouts, not one carousel recoloured</sub></td>
<td align="center" width="33%"><img src="assets/screens/home.png" width="250" alt="Home — tonight's call"><br><sub><b>Home</b><br>The verdict is the first thing on screen</sub></td>
<td align="center" width="33%"><img src="assets/screens/verdict.png" width="250" alt="Verdict — cook or order"><br><sub><b>Tonight's call</b><br>Confidence, reasoning, priced gap</sub></td>
</tr>
<tr>
<td align="center"><img src="assets/screens/receipt.png" width="250" alt="Monthly savings receipt"><br><sub><b>Receipt</b><br>Demo account with seeded meal logs</sub></td>
<td align="center"><img src="assets/screens/monthly.png" width="250" alt="Monthly log calendar"><br><sub><b>Monthly log</b><br>Every day accounted for</sub></td>
<td align="center"><img src="assets/screens/profile.png" width="250" alt="Profile and Swiggy connection"><br><sub><b>Swiggy hub</b><br>Live tool counts, not a logo</sub></td>
</tr>
</table>

---

## How it works

```
01  PANTRY      Scan the shelf with the camera, import Instamart order history, or type it.
02  CONSTRAINTS  Time tonight (15 / 35 / 60 min) · budget (₹150 / ₹200 / ₹350).
03  VERDICT      Gemini weighs pantry coverage, cook time and cost against delivery.
04  THE GAP      Each missing ingredient resolves to a live Instamart SKU with a real price.
05  CONFIRM      Nothing is ordered in one tap. The basket, bill and Swiggy page open first.
06  RECEIPT      Meals cooked, rupees kept, deliveries avoided — persisted, not decorative.
```

The loop only closes if step 06 is real. A savings claim you cannot audit is marketing, so every cooked meal is written to `meal_logs` and every rupee on the receipt is derived from those rows.

### The decision, end to end

<div align="center">
  <img src="assets/decision-flow.svg" alt="The 6 pm decision flow from pantry scan through Gemini verdict to Instamart basket or Swiggy Food and monthly savings receipt" width="100%">
</div>

When Swiggy throttles or the account has no serviceable address, the verdict still ships and the prices degrade to estimates with a visible note. The decision is the product; live pricing is the upgrade.

---

## Architecture

<div align="center">
  <img src="assets/architecture.svg" alt="Cook In system architecture connecting React 19 app, Express and SQLite API, 3-tier AI failover, and 4 Swiggy MCP servers" width="100%">
</div>

Three deliberate choices in there:

- **One global MCP queue, not one per endpoint.** Swiggy's limit is per caller, so pacing each endpoint separately still burns the budget four times faster than it should.
- **AI has three layers of fallback.** A 429 parks the key for five minutes and moves to the next key, then the next model, then OpenRouter, then a heuristic that always returns a decision. A demo that dies because a free tier ran dry is not a product.
- **Every write is re-read.** After `update_cart`, the cart is fetched again and the server's bill is what renders — no optimistic totals, no fake ₹.

---

## Swiggy MCP, actually wired

Four Builders Club servers, discovered at runtime — no hardcoded tool names, no mock transport anywhere in the codebase.

<div align="center">
  <img src="assets/mcp-oauth.svg" alt="Swiggy MCP OAuth 2.1 PKCE handshake and runtime tool discovery sequence" width="100%">
</div>

| Server | Tools | What it unlocks |
|---|:--:|---|
| **Instamart** | 16 | pantry import from order history, SKU search with real prices, cart, checkout |
| **Food** | 20 | restaurant search, dish orders, live delivery tracking |
| **Dineout** | 11 | table search when the plan is to go out |
| **Scenes** | 15 | experiences — the "we should do something" night |

Unconnected accounts get `HTTP 428` with an actionable body. `GET /swiggy/trace` returns a sanitised log of every discovery and tool call for the current session, which is how the numbers above are checkable instead of asserted.

---

## The AI layer

```jsonc
// GET /health — exact live capability map (reported from running server)
{
  "ok": true,
  "service": "cookin-api",
  "ai": "gemini",
  "aiModel": "gemini-3-flash-preview",
  "geminiKeys": { "configured": 2, "cooling": 0, "nextRetryInSeconds": 0 },
  "openrouterConfigured": true,
  "swiggy": "oauth",
  "recipes": 6,
  "version": "1.0.0"
}
```

- **Per-key, per-model quotas are real.** Free-tier Gemini limits apply to a key *and* a model, so rotation alone is not enough — the ladder (`gemini-3-flash-preview` → `gemini-flash-lite-latest` → `gemini-3.5-flash-lite`) is what keeps a live demo alive.
- **Rejected ≠ exhausted.** A `403` parks a key for an hour; a `429` parks it for five minutes. Calling a dead key on every request is how you turn a soft quota into a hard outage.
- **Vision is the same client.** `POST /stock/scan` sends a fridge photo and gets back matched ingredient rows — no separate OCR path.

---

## Why Swiggy, and what it is worth

Instamart's gross order value reached **₹28,496 cr** in FY26, up 94.1% YoY, while contribution sat at **−2.8% of GOV** (FY26). By Q2 FY27 contribution had improved to **−1.0% of GOV** — still negative — while Food earns **+3.4% of GOV** in adjusted EBITDA. Quick commerce is structurally a top-up channel: the basket is capped by the size of the intent that opened the app. The levers left are **basket size** and **frequency**, and both are planning problems.

<div align="center">
  <img src="assets/impact.svg" alt="Student cohort contribution scenarios and the cannibalisation break-even" width="100%">
</div>

A cooked night is priced as a platform decision, not a win:

```
gain  = gap basket ₹300 × planned contribution (+1.0% at +200 bps) = +₹3.00
loss  = Food AOV ₹400 × Food margin +3.4% × share displaced         = −₹13.60 per displaced night
```

The base case counts value **only on nights that would otherwise have been skipped**. The cohort comes from a student funnel: 50 campuses × 3,000 students × 60% cooking access × 50% order weekly × 10% adoption = **4,500 engaged students** → **3,780 cooked nights a month** → **₹1.36 L of contribution a year**. That is small — the student wedge does not repay a ₹5 cr build on its own, and we say so. It is a cheap testbed for the book-wide prize below.

| Scenario | Campuses | Adoption | Engaged | Contribution / yr (base case) |
|---|:--:|:--:|--:|--:|
| Conservative | 20 | 8% | 1,440 | ₹43.5 k |
| **Base (Yr 1)** | **50** | **10%** | **4,500** | **₹1.36 L** |
| Scale (Yr 3) | 300 | 20% | 54,000 | ₹16.3 L |

**Sensitivity — net ₹ per cooked night**

| Planned uplift | 0% displaced | 10% | 22% | 30% | 50% |
|---|---:|---:|---:|---:|---:|
| +0 bps (−1.0%) | −₹3.00 | −₹4.36 | −₹5.99 | −₹7.08 | −₹9.80 |
| +100 bps (0.0%) | ₹0.00 | −₹1.36 | −₹2.99 | −₹4.08 | −₹6.80 |
| **+200 bps (+1.0%)** | **+₹3.00** | **+₹1.64** | **+₹0.01** | **−₹1.08** | **−₹3.80** |

At +200 bps, up to **22%** of cooked nights can displace a Food order before net value turns negative. The pilot measures that share; nights with strong order intent route to Food instead. The prize is not the cohort: every **100 bps** of contribution across Instamart's ₹36,920 cr book is worth **₹369 cr a year**. Every assumption is a named constant in [`research/model.mjs`](research/model.mjs) — run `node research/model.mjs` to get these tables. Sources, stakeholders, risks, pilot gates and kill criteria are in [`BUSINESS_CASE.md`](BUSINESS_CASE.md).

---

## What is verified, and what is not

This section exists because a prototype that overclaims is worse than a smaller honest one.

| Claim | Status |
|---|---|
| MCP OAuth 2.1 + PKCE, dynamic client registration, token sealing | **Live** — completed against a real Swiggy account |
| `tools/list` across 4 servers → 62 tools | **Live** — reproduced on every reconnect |
| `get_addresses`, `search_products` with real SKUs and prices | **Live** |
| Gemini cook-vs-order verdict, including a live 95%-confidence run | **Live** — `aiModel` reported in `/health` |
| Receipt screen (₹8,820 / 49 meals / 17.2 kg / 117.6 kg CO₂) | **Demo data** — seeded meal logs on the demo account. CO₂ uses 2.4 kg CO₂e per delivery avoided; food waste uses 0.35 kg per meal |
| `update_cart` → `checkout` | **Blocked by Swiggy**, not by code: every saved address on the test account is outside an Instamart zone. The UI says so and keeps prices real |
| Cook Mode voice narration (`"Next" / "Back" / "Repeat"` + `Auto` advance) | **Live** — Web Speech synthesis + `SpeechRecognition` with manual fallback |
| SQLite persistence across reloads (`/stock`, `/shopping`, `/plan`, `/logs`) | **Live** — validated `3/3` locally & on Render (`cookin-qkvs.onrender.com`); demo starter seeded at signup |
| Campus survey (`n = 108`, Dec 3–21) | **Real primary data (`synthetic: false`)** — `n = 99` hostel/PG (`9` family-home excluded; PII redacted in `research/responses.csv`). **PASS** inside `n = 39` kitchen-access cohort on H3 (`4/5` weekly intent, `54.1% ≥4`) & `<₹100`-capped H4 (`46.9%`, `15/32`). Overall `n = 99`: `44.3%` `2+/wk` (`75.3% ≥1`), `₹450` median (`₹573` mean; `₹654` kitchen mean), `3/5` overall intent (60 mess-only), `4.4% → 31.1%` (**7×** lift) under `<₹100` cap. Run `node research/analyze.mjs` |
| 7-day instrumented diary (`n = 12`) | **Pending fieldwork** — `2` leads opted in; `diary` marked `pending_fieldwork` in `findings.json` |

---

## Run it

```bash
# terminal 1 — API on :8787  (Gemini + Swiggy MCP)
cd server
npm install
cp .env.example .env        # then add GEMINI_API_KEY (Swiggy needs no key — it's OAuth)
npm start

# terminal 2 — the app on :4321
cd prototype
npm install
npm run dev
```

Open **http://127.0.0.1:4321** (or the hosted single-service build at **https://cookin-qkvs.onrender.com**). A demo account is seeded on first boot, so onboarding, verdict, receipt and monthly log all have data. Deep-link any screen: `#home`, `#fork`, `#cart`, `#receipt`, `#recipe`, `#stocklist`, `#track`.

<details>
<summary><b>Environment variables</b></summary>

| Variable | Required | Purpose |
|---|:--:|---|
| `JWT_SECRET` | yes | 32+ chars, signs access tokens |
| `GEMINI_API_KEY` | yes | vision + reasoning |
| `GEMINI_API_KEY_2` | no | second free-tier key, rotated on quota |
| `GEMINI_MODEL` / `GEMINI_FALLBACK_MODELS` | no | model ladder order |
| `OPENROUTER_API_KEY` | no | cross-provider fallback |
| `SWIGGY_MCP_*_URL` | no | defaults to the four public MCP endpoints |

Secrets live in `server/.env` only. It is gitignored; `.env.example` documents every key.
</details>

---

## API surface

All authenticated routes require `Authorization: Bearer <token>`, and every request body is validated with zod before it reaches a handler.

| Group | Routes |
|---|---|
| Auth | `POST /auth/signup` · `POST /auth/login` · `POST /auth/refresh` · `POST /auth/logout` · `GET /auth/me` · `DELETE /auth/me` |
| Pantry | `GET /stock` · `POST /stock/items` · `PATCH /stock/items/:id` · `DELETE /stock/items/:id` · `POST /stock/scan` |
| Recipes | `GET /recipes` · `GET /recipes/:id` |
| Plan | `GET /plan` · `POST /plan/entries` · `PATCH /plan/entries` |
| Shopping | `GET /shopping` · `POST /shopping/items` · `PATCH /shopping/items/:id` · `POST /shopping/mark-all` · `DELETE /shopping/purchased` · `DELETE /shopping/items/:id` |
| Logs | `GET /logs` · `POST /logs` |
| Agent | `POST /agent/decide` · `POST /agent/pantry-import` · `GET /agent/receipt` |
| Swiggy | `POST /swiggy/connect` · `GET /swiggy/callback` · `GET/DELETE /swiggy/session` · `GET /swiggy/ecosystem` · `GET /swiggy/trace` · `GET /swiggy/addresses` · `GET /swiggy/tools` · `POST /swiggy/search` · `POST /swiggy/bulk-cart` · `POST/GET /swiggy/cart` · `POST /swiggy/checkout` · `POST /swiggy/order-food` · `GET /swiggy/track/:orderId` · `POST /swiggy/restaurants` · `POST /swiggy/dineout` · `POST /swiggy/scenes` · `GET /swiggy/orders` |

---

## Repository

```
prototype/          React 19 + Vite app — 22 screens, one design-token system
  src/app/          API client · store · pure storeReducer · types · recipe seed
  src/screens/      onboarding · home · verdict · cart · cook mode · receipt · monthly
  src/components/   sheet · gauge · toast · scan · share card · cart/ channels & modal
  src/styles/       tokens.css is the only place a colour is allowed to be defined
server/             Express + TypeScript API
  src/mcp/          OAuth 2.1 PKCE · tool resolution · pacing · cart normalisation · trace · HTML views
  src/services/     Gemini client with rotation + ladder · OpenRouter fallback · recognition · agent
  src/routes/       auth · stock · recipes · plan · shopping · logs · agent · swiggy
  src/seed/         recipes · demo meal history · demo starter plan & shopping list
  test/             end-to-end API smoke suite (3 tests)
render.yaml         Single-service Render Blueprint (Node 24 + static build)
research/           pre-registered protocol, n = 108 survey CSV, impact model, analysis scripts
_deck/              5-slide submission PDF, 14-slide appendix, source HTML
assets/             README banner, architecture & flow diagrams, impact chart, product screenshots
PRD.md · ARCHITECTURE.md · SCHEMA.md   product and system docs
```

---

## Checks

```bash
cd server    && npx tsc --noEmit && npm test     # typecheck + smoke (3/3)
cd prototype && npx tsc --noEmit && npm run build
node research/model.mjs                           # the impact tables above
node research/analyze.mjs                         # survey metrics -> research/findings.json
```


