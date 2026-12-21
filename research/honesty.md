# Cook In — Provenance & Honesty Ledger

This document explicitly separates **what is engineered and verified today** from **what requires live human fieldwork or OTP approval before final Round 1 submission (22 Dec 2026)**.

---

## 1. Real, Working, and Verified Today

| Component | Status | Evidence in Repository |
|---|---|---|
| **Swiggy MCP Auth Handshake** | ✅ Implemented & standards-compliant | `server/src/mcp/oauth.ts` — Dynamic Client Registration (`POST /auth/register`), OAuth 2.1 + PKCE `S256`, AES-256-GCM encrypted tokens at rest. |
| **Dynamic MCP Tool Discovery** | ✅ Implemented | `server/src/mcp/resolve.ts` — Runtime `tools/list` resolution across `/im` and `/food`, zero mock transport (`HTTP 428` when unconnected). |
| **Live AI Decision & Vision Stack** | ✅ Verified `200 OK` (Local + Render) | `server/src/services/ai.ts` — Verified live `200 OK` on both local and `https://cookin-qkvs.onrender.com` (`/stock/scan` detected `8` ingredients via `gemini-3-flash-preview`, `/agent/decide` `200 OK`, `openrouterConfigured: true`, `geminiKeys: { configured: 2 }`). |
| **End-to-End Prototype App** | ✅ Builds & runs cleanly | `prototype/` (22 React 19 scenes, constraint controls, Vision fridge scan sheet, animated monthly receipt + 9:16 share card) backed by Express + SQLite (`server/`). |
| **Reproducible Economics Model** | ✅ Audited & reproducible | `research/model.mjs` + `BUSINESS_CASE.md` — Cites Swiggy FY25–26 Annual Report & Q2 FY27 Shareholder Letter verbatim. |
| **Pre-Registered Research Pack** | ✅ Locked & automated | `research/survey.md`, `research/protocol.md`, `research/DEPLOY-SURVEY.md`, `research/analyze.mjs`. |

| **Two-Wave Primary Survey (`n = 28`)** | ✅ Collected & Audited (`synthetic: false`) | `research/responses.csv` + `research/findings.json` — `28` real students (`Dec 3–18, 2026`; `25` non-family, PII redacted). Reports passes (`4/5` weekly intent) and misses (`47.8%` `2+/wk`, `6.3%` → `37.5%` under `<₹100` cap) verbatim. |

---

## 2. Designed, Not Yet Executed (Action Required Next)

1. **Expand PG/Flat Reach + Complete 7-Day Diary (`n = 12`, `2` leads already opted in):**
   - `research/responses.csv` now holds `28` real fieldwork responses (`synthetic: false`), while `projected-responses.csv` / `.sample.csv` remain test fixtures only. `diary.csv` is **not yet collected** (`status: pending_fieldwork`).
   - **Action:** Recruit the `2` opted-in leads + `10` PG/kettle students into the 7-day diary, export `research/diary.csv`, and re-run `node research/analyze.mjs`.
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

