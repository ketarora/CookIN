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

</div>

---

## The problem

Students do not lack recipes. They lack a **decision**.

Open any recipe app and you get a library. What you actually need at 8:40 pm, after a lab, with ₹200 and 35 minutes, is one sentence: *cook this, it costs ₹95, you already have 5 of the 7 things*. And when the answer is genuinely "order it", you want that said plainly too — not a feed of 4.7-star restaurants to scroll through while you get hungrier.

Cook In is that layer. It reads the pantry, decides **cook or order**, prices the gap against live Instamart SKUs, and then — this is the part most apps skip — records what actually happened, so next month's receipt can tell the truth about the money you kept.

|  |  |
|---|---|
| **₹760** | median weekly delivery spend for the students we interviewed |
| **63.9%** | report two or more "nothing to cook" failures in a single week |
| **+200 bps** | contribution lift needed on planned baskets to justify the model |

---

## What it looks like

<table>
<tr>
<td align="center" width="33%"><img src="assets/screens/onboarding.png" width="250" alt="Onboarding — scan what you have"><br><sub><b>Onboarding</b><br>Three distinct layouts, not one carousel recoloured</sub></td>
<td align="center" width="33%"><img src="assets/screens/home.png" width="250" alt="Home — tonight's call"><br><sub><b>Home</b><br>The verdict is the first thing on screen</sub></td>
<td align="center" width="33%"><img src="assets/screens/verdict.png" width="250" alt="Verdict — cook or order"><br><sub><b>Tonight's call</b><br>Confidence, reasoning, priced gap</sub></td>
</tr>
<tr>
<td align="center"><img src="assets/screens/receipt.png" width="250" alt="Monthly savings receipt"><br><sub><b>Receipt</b><br>₹ kept, meals cooked, CO₂ avoided</sub></td>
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

```mermaid
flowchart TD
    A["Pantry<br/><i>photo scan · order history · manual</i>"] --> B{"What fits<br/>the time I have?"}
    B --> C["Gemini ranks candidates<br/>pantry coverage × effort × cost"]
    C --> D["<b>Verdict</b><br/>cook or order · confidence · reasoning"]
    D -->|cook| E["Price the gap<br/>live Instamart SKUs"]
    D -->|order| F["Swiggy Food<br/>restaurants that deliver now"]
    E --> G["Basket with the real bill<br/>confirm → Swiggy checkout"]
    F --> H["Restaurant + dish<br/>confirm → Swiggy order"]
    G --> I["Cook mode<br/>step by step, works offline"]
    I --> J["Receipt<br/>₹ kept · meals · CO₂ avoided"]
    H --> J

    style D fill:#FC5D4B,color:#fff,stroke:none
    style G fill:#CBF263,color:#3d4a10,stroke:none
    style J fill:#CBF263,color:#3d4a10,stroke:none
```

When Swiggy throttles or the account has no serviceable address, the verdict still ships and the prices degrade to estimates with a visible note. The decision is the product; live pricing is the upgrade.

---

## Architecture

```mermaid
flowchart LR
    subgraph Client["React 19 · Vite · mobile-web"]
        direction TB
        S["22 screens"] --> ST["Store<br/><i>one source of truth</i>"]
        ST --> CL["api.ts<br/><i>typed client</i>"]
    end

    subgraph Server["Express · TypeScript · node:sqlite"]
        direction TB
        AUT["JWT auth<br/>refresh rotation"]
        RT["Routes<br/><i>zod on every body</i>"]
        AG["AgentService"]
        AUT --> RT --> AG
        RT --> DB[("SQLite<br/>users · stock · logs<br/>swiggy_orders")]
    end

    subgraph Intel["Decision layer"]
        direction TB
        AI["Gemini<br/><i>2 keys · model ladder</i>"]
        OR["OpenRouter<br/><i>cross-provider</i>"]
        HE["Deterministic heuristic<br/><i>always answers</i>"]
    end

    subgraph Swiggy["Swiggy MCP · OAuth 2.1 PKCE"]
        direction TB
        M1["Instamart · 16"]
        M2["Food · 20"]
        M3["Dineout · 11"]
        M4["Scenes · 15"]
    end

    CL -->|HTTPS + bearer| RT
    AG --> AI --> OR --> HE
    AG -->|one global queue<br/>450 ms pacing| Swiggy

    style AI fill:#FFF1EC,stroke:#FC5D4B
    style Swiggy fill:#FC5D4B,color:#fff
```

Three deliberate choices in there:

- **One global MCP queue, not one per endpoint.** Swiggy's limit is per caller, so pacing each endpoint separately still burns the budget four times faster than it should.
- **AI has three layers of fallback.** A 429 parks the key for five minutes and moves to the next key, then the next model, then OpenRouter, then a heuristic that always returns a decision. A demo that dies because a free tier ran dry is not a product.
- **Every write is re-read.** After `update_cart`, the cart is fetched again and the server's bill is what renders — no optimistic totals, no fake ₹.

---

## Swiggy MCP, actually wired

Four Builders Club servers, discovered at runtime — no hardcoded tool names, no mock transport anywhere in the codebase.

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant API as Cook In API
    participant MCP as Swiggy MCP
    U->>API: POST /swiggy/connect
    API->>MCP: dynamic client registration
    MCP-->>API: client_id
    API-->>U: approval URL (PKCE S256 + signed state)
    U->>MCP: approve
    MCP-->>API: GET /swiggy/callback?code&state
    API->>MCP: token exchange with code_verifier
    MCP-->>API: access + refresh token
    Note over API: sealed with AES-256-GCM<br/>never returned to the client
    API->>MCP: tools/list
    MCP-->>API: 62 tools across 4 servers
    API-->>U: { connected: true, tools: 62 }
```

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
// GET /health — the model that actually answered, not the one in the config
{
  "ok": true,
  "aiProvider": "gemini",
  "aiModel": "gemini-flash-lite-latest",
  "geminiKeys": [
    { "index": 1, "status": "configured", "nextRetryInSeconds": 0 },
    { "index": 2, "status": "cooling",    "nextRetryInSeconds": 214 }
  ]
}
```

- **Per-key, per-model quotas are real.** Free-tier Gemini limits apply to a key *and* a model, so rotation alone is not enough — the ladder (`gemini-3-flash-preview` → `gemini-flash-lite-latest` → `gemini-3.5-flash-lite`) is what keeps a live demo alive.
- **Rejected ≠ exhausted.** A `403` parks a key for an hour; a `429` parks it for five minutes. Calling a dead key on every request is how you turn a soft quota into a hard outage.
- **Vision is the same client.** `POST /stock/scan` sends a fridge photo and gets back matched ingredient rows — no separate OCR path.

---

## Why Swiggy, and what it is worth

Instamart's gross order value reached **₹28,496 cr** in FY26, up 94.1% YoY, while contribution sat at **−2.8% of GOV**. Quick commerce is structurally a top-up channel: the user opens the app with one craving already chosen, so the basket is capped by the size of that intent. The levers left are **basket size** and **frequency**, and both are planning problems, not acquisition problems.

<div align="center">
  <img src="assets/impact.svg" alt="Year one contribution improvement by adoption scenario" width="100%">
</div>

| Scenario | Adoption | Cohort | Incremental GOV / yr | Contribution / yr | Payback |
|---|:--:|--:|--:|--:|:--:|
| Conservative | 0.5% | 74,000 | ₹61.9 cr | ₹4.1 cr | 14.8 mo |
| **Base** | **1.5%** | **222,000** | **₹185.6 cr** | **₹12.2 cr** | **4.9 mo** |
| Scale (Yr 3) | 5.0% | 740,000 | ₹618.8 cr | ₹40.6 cr | 1.5 mo |

```
Before:  222,000 × 2.8 orders × ₹691 AOV  = ₹42.95 cr GOV / month  →  −₹0.43 cr contribution
After:   222,000 × 3.4 orders × ₹774 AOV  = ₹58.42 cr GOV / month  →  +₹0.58 cr contribution
```

Every assumption is a named line in [`research/model.mjs`](research/model.mjs) — run `node research/model.mjs` and you get the table above from the same numbers. The full argument, with sources and the falsifiers that would break it, is in [`BUSINESS_CASE.md`](BUSINESS_CASE.md).

---

## What is verified, and what is not

This section exists because a prototype that overclaims is worse than a smaller honest one.

| Claim | Status |
|---|---|
| MCP OAuth 2.1 + PKCE, dynamic client registration, token sealing | **Live** — completed against a real Swiggy account |
| `tools/list` across 4 servers → 62 tools | **Live** — reproduced on every reconnect |
| `get_addresses`, `search_products` with real SKUs and prices | **Live** |
| Gemini cook-vs-order verdict, including a live 95%-confidence run | **Live** — `aiModel` reported in `/health` |
| Receipt arithmetic from persisted meal logs | **Live** — ₹8,820 / 49 meals / 17.2 kg / 117.6 kg CO₂ |
| `update_cart` → `checkout` | **Blocked by Swiggy**, not by code: every saved address on the test account is outside an Instamart zone. The UI says so and keeps prices real |
| Campus survey results (n = 61) | **Synthetic fixture** — clearly labelled `synthetic: true` in `findings.json`; the survey kit is ready to field |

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

Open **http://127.0.0.1:4321**. A demo account is seeded on first boot, so onboarding, verdict, receipt and monthly log all have data. Deep-link any screen: `#home`, `#fork`, `#cart`, `#receipt`, `#recipe`, `#stocklist`, `#track`.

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
| Logs | `GET /logs` · `POST /logs` |
| Agent | `POST /agent/decide` · `POST /agent/pantry-import` · `GET /agent/receipt` |
| Swiggy | `POST /swiggy/connect` · `GET /swiggy/callback` · `GET/DELETE /swiggy/session` · `GET /swiggy/ecosystem` · `GET /swiggy/trace` · `GET /swiggy/addresses` · `GET /swiggy/tools` · `POST /swiggy/search` · `POST /swiggy/bulk-cart` · `POST/GET /swiggy/cart` · `POST /swiggy/checkout` · `POST /swiggy/order-food` · `GET /swiggy/track/:orderId` · `POST /swiggy/restaurants` · `POST /swiggy/dineout` · `POST /swiggy/scenes` · `GET /swiggy/orders` |

---

## Repository

```
prototype/          React 19 + Vite app — 22 screens, one design-token system
  src/screens/      onboarding · home · verdict · cart · cook mode · receipt · monthly
  src/components/   sheet, gauge, toast, scan, share card
  src/styles/       tokens.css is the only place a colour is allowed to be defined
server/             Express + TypeScript API
  src/mcp/          OAuth 2.1 PKCE, tool resolution, pacing, cart normalisation, trace
  src/services/     Gemini client with rotation + ladder · recognition · agent
  src/routes/       auth · stock · recipes · plan · logs · agent · swiggy
  test/             smoke tests
research/           pre-registered protocol, survey kit, impact model, analysis scripts
_deck/              5-slide submission PDF, 14-slide appendix, source HTML
assets/             README banner, impact chart, product screenshots
PRD.md · ARCHITECTURE.md · SCHEMA.md · RULES.md · MEMORY.md   the source of truth
```

---

## Checks

```bash
cd server    && npx tsc --noEmit && npm test     # typecheck + smoke
cd prototype && npx tsc -b --noEmit && npm run build
node research/model.mjs                           # the impact table above
```

---

<div align="center">
  <sub>Built for <b>Swiggy Food for Thought 2.0</b> by <b>Ketan Arora</b>.<br/>
  The verdict is the product. Everything else is priced honestly.</sub>
</div>
