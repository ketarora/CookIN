# Cook In — Execution Plan & Pilot Roadmap

**Target Platform:** Swiggy App (Instamart + Food Delivery, starting with India's college student wedge)
**Architecture:** Live OAuth 2.1 + PKCE MCP Client (`mcp.swiggy.com/im`, `/food`) + Gemini Decision Layer

---

> **Campus pilot definition (before any build spend):** 2 campuses (one hostel-heavy, one PG/shared-flat), 6 weeks, 500 students onboarded (250 per campus), survey n ≥ 300, instrumented diary n = 50. Cost ≈ **₹0.57 lakh** (stipends ₹10,000 · 2 campus ambassadors ₹30,000 · hosting/API ₹15,000 · print/QR ₹2,000). Success gates: verdict acceptance ≥ 50%, basket acceptance ≥ 50% of cook verdicts, ≥ 4/12 diary users cook on 3+ days, median decision time ≤ 90 s, measured Food-displaced share ≤ 22%. Kill criteria: acceptance < 35% by week 3 → stop and pivot to an ingredient top-up shortcut; displaced share > 22% with uplift ≤ +100 bps → stop the cook push and keep Food routing; planned-basket contribution ≤ 0 → stop; any privacy incident → stop. Full argument in `BUSINESS_CASE.md` §5.

## 1. Three-Phase Execution Plan

### Phase 1: Prove the Loop (Weeks 1–4 · Pre-Pilot Campus Validation)
- **Owner / Team:** 2 students (1 Product/Design Lead + 1 Full-Stack Engineer — existing team)
- **Estimated Cost:** `₹0` (open-source stack + campus fieldwork; Gemini free tier / student credits)
- **Deliverables:**
  1. Complete live Swiggy phone OTP handshake once and archive end-to-end `tools/list → search_products → update_cart → view_cart → checkout` trace (`research/live-trace.json`) + 3-minute walkthrough video.
  2. Field Campus Survey (`research/DEPLOY-SURVEY.md`) to `n ≥ 60` hostel / PG / shared-flat students across campus blocks.
  3. Onboard `12` students into the 7-day instrumented prototype diary.
- **Success Gate (Go / No-Go):**
  - Survey H1 passes: `≥ 55%` report `≥ 2` cook-to-order planning failures in 7 days.
  - Median weekly delivery spend `≥ ₹600`.
- **Key Risk & Mitigation:** Live OAuth demo wobbles on stage → Keep pre-recorded OTP-verified screen capture + live trace logs in deck & video.

### Phase 2: Measure the Habit (Weeks 5–12 · Instrumented Campus Diary & Closed Beta)
- **Owner / Team:** Existing 2-person team + 1 Campus Operations / Data Analyst intern
- **Estimated Cost:** `₹2,400` direct participant stipends (`₹200 × 12` diary completers, paid unconditionally so usage isn't bribed) + `₹3,000` cloud hosting/API buffer = **`₹5,400` total**
- **Deliverables:**
  1. Complete 7-day diary across 84 student-nights; instrument funnel (`verdict shown → verdict accepted → basket built → meal actually cooked`).
  2. Re-run `node research/analyze.mjs` on real CSVs and lock Go/No-Go report.
  3. Refine prompt & pantry-matching heuristics around top failure reasons (e.g., 10-minute hostel induction recipes vs full-kitchen dishes).
- **Success Gate (Go / No-Go):**
  - `≥ 4 of 12` participants cook from a Cook In verdict on `3+` days in a week.
  - Basket acceptance rate `≥ 50%` of verdicts shown; median time-to-decision `≤ 90s`.
- **Key Risk & Mitigation:** Low mid-week diary adherence → Automated 7:30 PM WhatsApp check-in nudge + morning "did you cook it?" 1-tap reply.

### Phase 3: Earn the Pilot (Months 4–12 · Swiggy Instamart In-App Integration)
- **Owner / Team:** 4–6 person Swiggy pod (1 PM, 2 Backend/MCP Engineers, 1 Mobile Engineer, 1 Data Scientist, 1 Design)
- **Estimated Cost:** **`~₹5.0 Cr`** fully-loaded engineering + ops cost for two quarters (the ₹5 Cr build baseline in `research/model.mjs`). The student wedge does not repay this on its own (base case ₹1.36 L/yr); release is gated on the campus pilot and must earn payback through book-wide contribution (₹369 cr per 100 bps).
- **Deliverables:**
  1. Ship **"Tonight's Call"** as a native card inside Swiggy Student Rewards & Instamart home (not a standalone app — zero new install friction).
  2. Wire real-time dark-store SKU inventory & promo margin weights into ingredient matching (favouring high-margin private-label / staples attach).
  3. Expand routing to **Dineout & Scenes** MCP servers for group/weekend student nights.
  4. Run 8-week randomized A/B test (`n = 50,000` campus-tier MTUs vs matched control) measuring net platform GOV and **order-level contribution margin**, not just AOV.
- **Dependencies:**
  - Swiggy PM sponsorship & Student Rewards distribution placement.
  - Dark-store inventory stability for top 40 student staple SKUs.
  - Food + Instamart shared cart attribution telemetry (so "Order instead" credit stays visible).

---

## 2. Timeline / Gantt

```
Timeline    Wk 1-2   Wk 3-4   Wk 5-8   Wk 9-12   Mo 4-6    Mo 7-9    Mo 10-12
            |----- Phase 1 -----|
Survey ≥60  [======]
Live MCP             [====]
Diary n=12                    |--- Phase 2 ---|
Habit Prep                    [======]
Data Gate                              [======]
Instamart Pod                                   |--------- Phase 3 ---------|
In-App Card                                     [========]
SKU Margin Engine                                         [=========]
50k A/B Contribution Pilot                                          [========]
```

---

## 3. Cost & KPI Summary Table

| Phase | Duration | Team | Estimated Cost | Primary Deliverable | Hard Success Metric |
|---|---|---|---|---|---|
| **1. Prove** | Weeks 1–4 | 2 students | **₹0** | Live MCP trace + `n=108` campus survey (done) | `≥55%` report `≥2` weekly plan failures (`75.3%` `≥1`; `44.3%` `2+`; `n=39` kitchen wedge isolated) |
| **2. Measure** | Weeks 5–12 | 2 + 1 analyst | **₹5,400** | 84-day instrumented campus diary | `≥4/12` cook `3+` days; `≥50%` basket accept |
| **3. Scale** | Months 4–12 | 4–6 Swiggy pod | **~₹5.0 Cr** | In-app Instamart module + 50k A/B test | Net Food + Instamart contribution > 0; displaced Food share ≤ 22% |

---

## 4. Risk Register & Falsifiers

| Risk | Likelihood | Impact | Mitigation / Kill Switch |
|---|---|---|---|
| **Students ignore verdict & browse anyway** | Medium | High | Test single-decision card vs multi-option list in Week 5; if acceptance `< 35%`, pivot UI from "verdict" to "3-ingredient basket shortcut". |
| **Cannibalisation of Swiggy Food orders** | Medium | High | Every "Order instead" verdict routes natively to Swiggy Food MCP. Track **net platform contribution across Food + Instamart**, never grocery alone. |
| **Planned baskets carry no margin lift** | Medium | Critical | Primary Phase 3 A/B metric is **contribution margin**, not AOV. If `Δ contribution ≤ 0` at Month 9, pause scale immediately. |
| **Cold-start empty pantry** | High | Medium | Zero-typing bootstrap via MCP `get_orders` + fallback Gemini Vision shelf scan. |
| **Privacy / consent for order-history import** | Medium | High | Explicit opt-in at Swiggy connect, minimum storage, `DELETE /auth/me`, no phone or email in research data, DPDP-aligned retention note. |
| **AI price or verdict errors** | Medium | Medium | Live SKU prices; estimates shown as estimates; confidence score shown; deterministic heuristic fallback; user confirms before any write. |
| **Swiggy MCP rate limits (429)** | High | Medium | Shared per-account queue (450 ms pacing), tool-discovery cache, actionable message in UI, ~60 s between live runs. |
| **Instamart serviceability / hostel kitchen access** | High | High | Validate serviceability by segment in week 1; screener on cooking access; "order" verdict is a first-class outcome. |

