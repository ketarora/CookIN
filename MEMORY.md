# Cook In — Decision Log

Append-only. When a new decision conflicts with one below, don't overwrite — add a new entry that supersedes it explicitly and say why.

---

### 2026-07-28 — Modular monolith over microservices for MVP
**Decision:** Single NestJS backend with internal module boundaries, not separate deployed services.
**Why:** Team/scale doesn't justify the operational overhead yet. Revisit only if a specific module (e.g., image recognition) develops independent scaling needs.

### 2026-07-28 — Fridge-scan recognition via third-party API, not custom model
**Decision:** Wrap a vendor food-recognition API behind `RecognitionService`, don't train in-house.
**Why:** De-risks the highest-uncertainty part of the product for MVP speed. Vendor is swappable because nothing outside `RecognitionService` knows which vendor is used.

### 2026-07-28 — Low-confidence scan results require manual user confirmation
**Decision:** Never silently trust a low-confidence ingredient detection; surface it for user edit/confirm.
**Why:** A wrong ingredient list breaks trust in the app's core differentiating feature faster than almost any other bug would.

### 2026-07-28 — Beginners are the primary build target, not Health Enthusiasts
**Decision:** v1 scope, UX tone, and onboarding are all built for the Beginner segment specifically. Health Enthusiast features (macro precision, portion tracking) are explicitly deferred to Phase 3+.
**Why:** Per original research, Beginners are also the hardest segment to retain — under-designing for them now means losing the core segment permanently, not just delaying a nice-to-have.

### 2026-07-28 — Visual identity keeps warmth over clinical health-app conventions
**Decision:** Coral/orange primary, flat line-art illustration, Nunito Sans — explicitly not blue/green clinical dashboard aesthetics.
**Why:** Original brand rationale: orange breaks the "healthy = green" stereotype and keeps the tone approachable rather than intimidating for total beginners.

### 2026-11-28 — High-fidelity UI prototype is a web build; Expo remains the ship target
**Decision:** The design replication lives in `prototype/` (React + TypeScript + Vite, phone frame, 19 scenes). The existing `client/` Expo app is untouched, not deleted. `PLAN.md` §4 records this as an open decision for the human to confirm.
**Why:** The COOKIN.pdf deck is a mobile UI case study and the fastest, most faithful way to review it is an instantly runnable build with precise motion and tokens. Deviates from ARCHITECTURE.md's React Native client — flagged, not silently reversed. Porting is structural (same tokens, same component names), so either direction stays cheap.

### 2026-11-28 — Accessibility-safe text variants added to the palette
**Decision:** Keep `#FC5D4B` for fills/borders/arcs, but small coral text on white uses `#D8402C` (`--coral-ink`); lime labels use a darker lime-olive. Documented in `prototype/src/styles/tokens.css`.
**Why:** The deck's coral and lime are ~3.3:1 and ~1.4:1 on white — acceptable for large shapes, not for 10px labels. Same hue, honest contrast, no visual-system drift. Reversible in one token if strict fidelity is preferred.

### 2026-11-29 — Swiggy integration is live OAuth only; mock transport deleted
**Decision:** The Swiggy layer is a real MCP client against `mcp.swiggy.com` (`/im`, `/food`, later `/dineout`, `/scenes`). The bundled mock server and its catalog are deleted. There is no `SWIGGY_MCP_TOKEN`; each user connects their own account through the in-app OAuth flow.
**Why:** The Food for Thought brief scores Swiggy MCP usage directly, and a mock transport cannot demonstrate it. The previous build silently served mock data whenever no token was configured, which made the demo look finished when it was not.
**How:** Dynamic client registration (`/auth/register`) + authorization code with PKCE S256 against `https://mcp.swiggy.com/auth/{authorize,token}`; access/refresh tokens AES-256-GCM sealed in SQLite and refreshed on expiry; app intents resolved to real tool names from the live `tools/list` so renamed Swiggy tools do not break the app; unconnected accounts receive HTTP 428 and the UI offers the connect flow.
**Deviation:** tokens live in local SQLite (sealed) rather than a secrets manager — acceptable for a single-user local prototype, must move to a keyed secret store before any hosted deployment.

---

### 2026-11-30 — Swiggy 429s are a sliding-window quota; the client paces itself
**Decision:** All MCP traffic for an endpoint now goes through one serial queue with a 350ms gap, retries a 429 twice using `Retry-After` (else 2.5s → 5s backoff), sets a cooldown on that endpoint so nothing else is sent during the penalty, and caches read-only tool results for 45s. Tool discovery is cached 30 minutes and serves a stale catalogue rather than failing when discovery is throttled. `mcpEcosystem` is sequential, not `Promise.all`.
**Why:** A verified probe showed `initialize` returning 200 while `tools/call` returned 429 — so it is a per-call sliding window, not an auth or outage problem. The burst came from our side: four parallel handshakes on the ecosystem screen plus three searches per verdict, each of which the client retried after only 600ms. Retry backoff shorter than the window is indistinguishable from hammering.
**Verified:** after pacing, `search_products` returned real SKUs and a verdict priced live (`livePriced:true`, Corn Starch ₹29) in ~9s with no 429.

### 2026-11-30 — Swiggy MCP call contract corrected against the live servers
**Decision:** `mcpCall` now resolves the account's delivery address and injects it (`addressId` + `selectedAddressId` + coordinates) into every Instamart cart tool; it detects tool-level failures (`success:false`), rotates up to three saved addresses when Swiggy reports one as unserviceable, normalises `get_cart` into the bill shape the UI renders, and returns HTTP 429 with actionable copy when Swiggy rate-limits.
**Why:** A transport-level 200 was being treated as success, so the UI showed a green “live” tick while Swiggy had actually rejected the call ("addressId is required"). `update_cart` was also resolving to `add_gift_pack_to_cart` because the intent pattern `/add_.*cart/` was greedy. And `get_cart` returns `cartTotalAmount`/`billBreakdown`, not the fields the client read — which is why the basket always looked empty.
**Verified live:** `tools/list` (17 Instamart tools), `get_addresses`, `search_products` with real SKUs and prices, and an agent verdict priced from them (`livePriced:true`, Corn Starch ₹29). **Not verified:** `update_cart`/`checkout` — every saved address on the test account is outside Instamart's delivery zone, which Swiggy reports as a business error. The UI now says exactly that instead of failing generically.

### 2026-11-29 — Submission is evidence-led; validation is pre-registered, not asserted
**Decision:** The submission bundle is `_deck/deck.html` (14 slides, print-to-PDF) + `BUSINESS_CASE.md` + `research/`. The business case is modelled on publicly reported Swiggy filings, and every validation claim is tied to a pre-registered hypothesis in `research/protocol.md` with a runnable analysis script (`analyze.mjs`). Where data does not exist yet, the artefact says so rather than inventing it.
**Why:** The prototype side was already strong; the lost marks were all in insight, impact and execution. Those are earned by cited evidence and a falsifiable plan, not by more screens.
**Cost:** `research/responses.sample.csv` and `diary.sample.csv` are synthetic fixtures and are labelled as such in the output. They are safe to demonstrate the pipeline and must not be cited as results.

### 2026-11-29 — Demo accounts receive a seeded three-week cooking history
**Decision:** `seedDemoHistory()` writes 20 days of plausible `activity_logs` at signup so the receipt and track screens show a real loop instead of zeros.
**Why:** An all-zero receipt reads as a broken feature during review. The screens are built and correct; they simply had no history to render.
**Deviation:** This is demo-only and would be removed before any production deploy — real accounts must start empty. Flagged in code and in `SUBMISSION.md`.

### 2026-11-30 — MCP pacing is account-wide, not per-endpoint (supersedes the per-endpoint queue above)
**Decision:** All four Swiggy endpoints share ONE serial queue with a 450ms gap. A 429 from any server cools every server down, because the limiter is per caller. Tool discovery now goes through one shared catalogue cache (`toolList`) used by intent resolution, the ecosystem panel and the checkout screen instead of a fresh `tools/list` per screen. `addressBook` no longer converts a 429/401/403 into an empty address list; only shape errors are swallowed.
**Why:** The earlier per-endpoint queue still fired four handshakes (`initialize` + `notifications/initialized` + `tools/list`) within milliseconds when the ecosystem panel loaded, and `/swiggy/ecosystem` re-listed tools on every request. Per-endpoint pacing cannot see a budget shared by all four. Swallowing a throttled address lookup also produced the misleading "addressId is required" on the next cart write, blaming the user's account for our rate limit.
**Verified:** typecheck + `npm test` green; the ecosystem panel now serves cached tools when discovery is throttled instead of reporting "0 tools, down".

### 2026-11-30 — Two Gemini keys rotate on quota, behind a model ladder
**Decision:** `GEMINI_API_KEY` / `GEMINI_API_KEY_2` (each may hold a comma-separated list). A 429 or 403 parks that key (5 min for quota, 60 min for rejected) and the next key is tried; only when every key refuses does the ladder move to the next model; OpenRouter is last. Ladder: `gemini-3-flash-preview` → `gemini-flash-lite-latest` → `gemini-3.5-flash-lite`. `/health` exposes `aiModel`, `geminiKeys.configured/cooling/nextRetryInSeconds`.
**Why:** Google's quota is per key *and* per model. On 2026-11-30 both keys returned 429 for `gemini-3-flash-preview` while both answered 200 on `gemini-flash-lite-latest` — so a key-only fallback and a model-only fallback would each have failed alone. `gemini-3.8-flash` was unusable in the demo window (503 high demand / client timeout) and `gemini-2.5-*` now 404s for new keys.
**Verified:** live verdicts returned `source:'ai'` at confidence 0.95 in ~3s on both audit runs with the primary model exhausted.

### 2026-11-30 — Swiggy's gateway can return a bodyless 429 that no client strategy fixes
**Observation:** after a long audit burst, `initialize` to `https://mcp.swiggy.com/im` returned `429` with `content-length: 0`, no `Retry-After`, `x-data-origin: mcp-swiggy_agentgateway`, and still returned 429 after 75s of silence. The same call had returned 200 minutes earlier.
**Consequence:** this is a caller-level block, not a business error, and the app cannot pace its way out of it. The UI copy stays honest ("Wait about a minute and try again"), and a demo should budget one ecosystem load + one verdict + one cart write rather than repeated audits. Do not treat a 429 as evidence that the integration is broken.

---

*(Add new entries above this line as decisions are made. Do not delete prior entries even if later superseded — mark supersession explicitly instead.)*
