# Cook In — Provenance & Honesty Ledger

This document explicitly separates **what is engineered and verified today** from **what requires live human fieldwork or OTP approval before final Round 1 submission (22 Dec 2026)**.

---

## 1. Real, Working, and Verified Today

| Component | Status | Evidence in Repository |
|---|---|---|
| **Swiggy MCP Auth Handshake** | ✅ Implemented & standards-compliant | `server/src/mcp/oauth.ts` — Dynamic Client Registration (`POST /auth/register`), OAuth 2.1 + PKCE `S256`, AES-256-GCM encrypted tokens at rest. |
| **Dynamic MCP Tool Discovery** | ✅ Implemented | `server/src/mcp/resolve.ts` — Runtime `tools/list` resolution across `/im` and `/food`, zero mock transport (`HTTP 428` when unconnected). |
| **Live AI Decision & Vision Stack** | ✅ Verified `200 OK` | `server/src/services/ai.ts` — Verified live against `gemini-3-flash-preview` and `gemini-flash-lite-latest`, with automatic failover to OpenRouter (`openrouter/free`, `nvidia/nemotron-3.5-super-vl:free`) and deterministic heuristic fallback. |
| **End-to-End Prototype App** | ✅ Builds & runs cleanly | `prototype/` (22 React 19 scenes, constraint controls, Vision fridge scan sheet, animated monthly receipt + 9:16 share card) backed by Express + SQLite (`server/`). |
| **Reproducible Economics Model** | ✅ Audited & reproducible | `research/model.mjs` + `BUSINESS_CASE.md` — Cites Swiggy FY25–26 Annual Report & Q2 FY27 Shareholder Letter verbatim. |
| **Pre-Registered Research Pack** | ✅ Locked & automated | `research/survey.md`, `research/protocol.md`, `research/DEPLOY-SURVEY.md`, `research/analyze.mjs`. |

---

## 2. Designed, Not Yet Executed (Action Required Before Submission)

1. **Primary Campus Fieldwork (`n ≥ 60` survey + `n = 12` 7-day diary):**
   - `research/responses.sample.csv` and `research/projected-responses.csv` are **synthetic test fixtures** used to verify `analyze.mjs` and illustrate expected distributions. They must **never** be presented to judges as collected field responses.
   - **Action:** Deploy `research/DEPLOY-SURVEY.md` on Google Forms across campus hostels/PGs over 5 days, export real CSV to `research/responses.csv`, and re-run `node research/analyze.mjs`.
2. **Swiggy Account OTP & End-to-End Live Order Trace:**
   - Completing OAuth approval requires a human phone number + OTP on `mcp.swiggy.com`.
   - **Action:** Click **Connect Swiggy** inside the running prototype (`#fork`), complete the OTP once, execute `get_orders → search_products → update_cart → view_cart`, save logs to `research/live-trace.json`, and capture screenshots/video.
3. **Final Video Walkthrough Recording:**
   - **Action:** Record a 2:30–3:00 min screen capture following `research/VIDEO-SCRIPT.md` showing the live verdict flip (`Cook` ↔ `Order`), Vision fridge scan, MCP flow, and monthly receipt.

---

## 3. What Changes If Primary Fieldwork Falsifies the Thesis

Per `research/protocol.md`:
- **If H1 fails (`< 55%` report `≥ 2` weekly planning failures):** Do not cherry-pick subgroups. Reframe Slide 1 around the observed bottleneck (e.g., *missing single ingredients* rather than *indecision*) and pivot the hero card from "verdict" to "missing-ingredient one-tap top-up."
- **If D1 fails (`< 4/12` cook `3+` times after accepting basket):** Highlight the shopping-toy gap transparently in Slide 5 and propose cook-mode reminders / hostel-specific 1-pot recipes as Phase 2 remediation.

