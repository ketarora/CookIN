# Cook In — Business Case

Companion to `_deck/Cook-In-Submission-5-Slides.pdf` (5-slide submission), `_deck/submission-deck.html` and `_deck/deck.html` (extended appendix). Every market number is either taken from a cited public filing or computed from a stated assumption. The model is reproducible: run `node research/model.mjs`.

> **Research status (read this first).** Primary campus survey data (`n = 108` collected Dec 3–21, 2026; `n = 99` eligible non-family hostel/PG students after excluding `9` family-home respondents; PII redacted in `research/responses.csv`) is now live in `research/findings.json` (`synthetic: false`). Where overall hypotheses missed pre-registered bars (`44.3%` vs `55%` on H1; `3/5` intent overall; `4.4%` unconditional 1-tap on H4), those misses are reported verbatim and directly drove two product pivots: segmenting the `n = 39` kitchen-access wedge (`4/5` intent PASS, `46.9%` `<₹100` 1-tap PASS) vs routing the `n = 60` mess-only cohort to `"Order tonight"`, plus the `<₹100 Gap Cap` that lifts overall 1-tap acceptance **7×** (`4.4%` → `31.1%`). The 7-day instrumented diary (`n = 12`, `2` opted-in leads) remains unexecuted and is never fabricated.

---

## 1. Campus Insight

**Measured finding (`n = 108` survey; `n = 99` eligible non-family cohort):** students do not lack recipes; they lack a **low-friction 6 PM decision that respects campus kitchen & fee constraints**.

At 8:40 pm, after a lab, with ₹200 and 35 minutes, the useful output is one sentence: *cook this, it costs ₹95, and you already have 5 of the 7 ingredients* — or an equally plain *"Order tonight"* when there's no stove. Real primary findings (`research/analyze.mjs`):

- **Weekly friction (`n = 97` H1 respondents):** **75.3%** experienced ≥1 cook-vs-order failure in the past 7 days (**44.3%** `43/97` reported `2+`, below our `55%` H1 gate; `76.9%` ≥1 and `48.7%` `2+` among students with kitchen access); **62.9%** rated the assistant `≥3/5` on appeal (`3/5` overall median weekly intent, `34%` scoring `4–5/5`).
- **Campus kitchen reality & segmentation (`n = 99` non-family):** **60** (`60.6%`) have **mess-only / zero cooking allowed**, **31** (`31.3%`) have **kettle/induction only** (no fridge), and **8** (`8.1%`) have a full/shared kitchen. Treating both segments identically fails: **kitchen-access students (`n = 39`, `₹654/wk` mean spend) PASS H3 (`4/5` median intent, `54.1%` scoring `4–5/5`) and PASS `<₹100`-capped H4 (`46.9%`, `15/32`, `5×` lift)**, while **mess-only students (`n = 60`, `21.7% ≥4/5`)** need first-class `"Order tonight"` routing (`Swiggy Food` / `Dineout`).
- **The `<₹100` Gap Cap pivot (`n = 90` H4 respondents):** Blind 1-tap basket checkout failed our H4 gate at **4.4%** (`4/90`) because delivery fees + missing-item cost topped blockers (`36/94` responders), followed by privacy concerns (`28` combined), pantry-update laziness (`23`), post-class fatigue (`22`), and recipe distrust (`22`). Adding the **`<₹100` Gap Cap** lifts combined 1-tap acceptance **7× to `31.1%` (`28/90`) overall** (**`46.9%`** among kitchen-access students), and **85.6%** shift habits for `≤ ₹2,000/mo` savings (`63.3%` at `≤ ₹1,000/mo`).

The prototype now encodes all three findings: the **`<₹100 Gap Cap` guard** on `ForkScreen`, zero-typing `get_orders` pantry bootstrap, and first-class `"Order instead"` routing via Swiggy Food. Full pre-registered rules sit in `research/protocol.md`.

## 2. Proposed Solution

Cook In is a planning layer that decides **cook or order** before the order is placed:

1. **Read the pantry** — from the user's own Instamart order history via Swiggy MCP `get_orders`, a fridge photo, or manual entry.
2. **Decide** — one verdict (cook or order), with a confidence score and reasoning, given time (15 / 35 / 60 min) and budget (₹150 / ₹200 / ₹350).
3. **Price the gap** — each missing ingredient resolves to a live Instamart SKU with a real price.
4. **Confirm** — the basket, bill and Swiggy page open before anything is ordered. No silent checkout.
5. **Route the other night** — when the verdict is "order", the flow hands off to Swiggy Food instead of forcing a cook.
6. **Receipt** — every cooked meal is written to `meal_logs`; the monthly receipt is derived from those rows.

**Why Swiggy:** order history is the best pantry data available and only Swiggy has it; the same app can route both outcomes (cook → Instamart gap basket, rushed → Food order); and the planner captures the user before the order intent is fixed.

## 3. User Journey & Stakeholders

**Student journey:** open at dinner time → confirm pantry and constraints → read one verdict → accept or reject → if cook, review the gap basket and confirm → cook → next-morning log → monthly receipt. Failure states are explicit: no serviceable address, Swiggy rate limit, low-confidence photo scan, and an ignored verdict are all shown to the user, never hidden.

| Stakeholder | What they do | What changes for them | Risk to manage |
|---|---|---|---|
| **Student** | Uses the verdict, buys the gap basket, cooks | One decision instead of a scroll; a receipt they can audit | Advice must be cheap and quick, or it gets ignored |
| **Dark-store picker / store team** | Picks and packs the Instamart basket | Planned multi-ingredient baskets raise pick load per order; top-40 student staple SKUs need stock cover | Pick time and in-store substitution rates |
| **Delivery partner** | Delivers the gap basket | Fewer single-item Food orders, more planned grocery baskets per route | Order density and wait time at dark stores |
| **Restaurant partners** | Fulfil Food orders on rushed nights | Not removed from the journey: "order" verdicts and rushed nights route to Food | Keep rushed nights routed to Food rather than pushing cooks |
| **Swiggy platform** | Owns the surface, data and margin | Instamart planning layer; net contribution is measured across Food and Instamart together | Food cannibalisation (§4.3) |

## 4. Business Impact

### 4.1 Market facts (cite with period)

- **FY2025–26 Annual Report:** Instamart GOV ₹28,496 cr, +94.1% YoY; 12.3 M monthly transacting users; AOV ₹691 (+34.4%); contribution **−2.8% of GOV**; adjusted EBITDA −12.3% of GOV; 412 M orders; 1,143 dark stores.
- **Q2 FY2027 Shareholder Letter (22 Oct 2026):** Instamart GOV ₹9,230 cr; contribution **−1.0% of GOV**; platform MTU 27.8 M (Food 19.8 M, Instamart 14.8 M); Food adjusted EBITDA **+3.4% of GOV**.

Both contribution figures are stated with their period: −2.8% is FY26, −1.0% is Q2 FY27. The model uses −1.0%. Figures are as publicly reported and have **not** been independently re-verified against the filings; verify each one before quoting it outside this repo.

### 4.2 Why the planning layer can matter

Quick commerce is structurally a top-up channel: the basket is capped by the size of the intent that opened the app. The levers left are **basket size** and **frequency**, and both are planning problems. The claim under test is narrow: **a planned gap basket carries better contribution than a top-up basket, and a skipped night converted into a planned basket adds GOV the platform did not have.**

### 4.3 The cannibalisation price

A cooked night is not free money. If the student would otherwise have ordered Food, Swiggy loses that order's margin and gains only the margin on the Instamart gap basket:

```
net contribution per cooked night = gap basket × planned contribution rate
                                    − Food AOV × Food margin rate × share displaced
```

Base inputs (`research/model.mjs`):

| Input | Value | Type |
|---|---|---|
| Food margin rate | +3.4% of GOV | Q2 FY27 Food adj. EBITDA (proxy) |
| Food AOV | ₹400 | **Assumption** — verify against filings |
| Margin forgone per lost Food order | ₹13.60 | Derived |
| Gap basket AOV | ₹300 | **Assumption** — measure in pilot |
| Planned-basket contribution | −1.0% + 200 bps = +1.0% | **Pilot hypothesis**, tested at +0 / +100 / +200 bps |
| Gain per cooked night at +200 bps | ₹3.00 | Derived |

**Base case:** count value **only on nights that would otherwise have been skipped** (displaced share = 0). At +200 bps the gap basket contributes **₹3.00** per cooked night. If cooked nights displace Food orders, the value falls by **₹13.60** per displaced night.

### 4.4 Cohort, built from students

```
Campuses 50 × 3,000 students            = 150,000 students
× 60% with cooking access (stove / basic / shared kitchen) = 90,000
× 50% order delivery at least weekly      = 45,000 eligible
× 10% Year-1 adoption                     = 4,500 engaged students
× 6 delivery orders / month               = 27,000 orders
× 40% pass through a verdict              = 10,800 verdicts
× 35% say "cook"                          = 3,780 cooked nights / month
```

The frequency and AOV lifts that appeared in an earlier draft (+21% frequency, +12% AOV) are **removed from the base case**. They were assertions, not evidence. The pilot measures them; until then they are upside, not input.

### 4.5 Sensitivity: net ₹ per cooked night

| Planned-basket uplift | Displaced 0% | 10% | 22% | 30% | 50% |
|---|---:|---:|---:|---:|---:|
| +0 bps → −1.0% | −₹3.00 | −₹4.36 | −₹5.99 | −₹7.08 | −₹9.80 |
| +100 bps → 0.0% | ₹0.00 | −₹1.36 | −₹2.99 | −₹4.08 | −₹6.80 |
| **+200 bps → +1.0%** | **+₹3.00** | **+₹1.64** | **+₹0.01** | **−₹1.08** | **−₹3.80** |

- **Break-even displaced share at +200 bps:** 22% of cooked nights.
- **Break-even uplift with no displacement:** just above 100 bps.
- **Design rule:** Cook In asks a verdict **before** the user has decided to order. Nights with strong order intent or no time route to Food. That keeps displacement near zero by design, and the pilot measures the real share.

### 4.6 Scenarios (base case: nights otherwise skipped)

| Scenario | Campuses | Adoption | Engaged | Cooked nights / mo | Gap GOV / yr | Contribution / yr |
|---|---|:--:|--:|--:|--:|--:|
| Conservative | 20 | 8% | 1,440 | 1,210 | ₹43.6 L | ₹43,546 |
| **Base (Yr 1)** | **50** | **10%** | **4,500** | **3,780** | **₹1.36 cr** | **₹1.36 L** |
| Scale (Yr 3) | 300 | 20% | 54,000 | 45,360 | ₹16.33 cr | ₹16.33 L |

**Read this honestly:** the student wedge does **not** repay a ₹5 cr in-app build on its own. It is not meant to. The wedge is a cheap testbed (pilot cost ≈ ₹0.6 lakh in §5) that proves the planning layer changes baskets at all. The ₹5 cr build (4–6 person pod for two quarters) is justified only by the book-wide option below, and is gated on the pilot.

### 4.7 The prize, if the planning layer works

Every **100 basis points** of contribution across Instamart's ₹36,920 cr annualised GOV is worth:

```
₹36,920 cr × 1.0% = ₹369 cr of annual contribution
```

That is the distance between −1.0% and break-even. The student pilot is the evidence that earns the right to run the book-wide A/B test.

## 5. Execution Plan & Campus Pilot

**Pilot (weeks 1–6, already designed and pre-registered):**

| Item | Definition |
|---|---|
| Campuses | 2 — one hostel-heavy, one PG / shared-flat |
| Duration | 6 weeks |
| Users | 500 students onboarded (250 per campus); survey n ≥ 300; instrumented diary n = 50 |
| Cost | **≈ ₹0.57 lakh**: stipends ₹10,000 (50 × ₹200, paid on completion) · 2 campus ambassadors ₹30,000 · hosting + API ₹15,000 · print/QR ₹2,000 |
| Data captured | Verdicts shown → accepted → basket shown → ordered → cooked; Food orders from the same users (to measure displaced share); skipped nights |
| Success gates | Verdict acceptance ≥ 50% · basket acceptance ≥ 50% of cook verdicts · ≥ 4 of 12 diary users cook on 3+ days · median decision time ≤ 90 s · measured displaced share ≤ 22% |
| Kill criteria | Acceptance < 35% by week 3 → stop and pivot to an ingredient top-up shortcut · displaced share > 22% with uplift ≤ +100 bps → stop the cook push and keep the Food-routing feature · planned-basket contribution ≤ 0 → stop · any privacy incident → stop |

**After the pilot (gated):**

1. **Months 4–6:** embed "Tonight's Call" in Swiggy Student Rewards / Instamart; wire dark-store SKU stock and margin weights into ingredient matching; validate Instamart serviceability near campuses by segment.
2. **Months 7–12:** 8-week randomised A/B on 50,000 campus-tier MTUs against a matched control, measuring **net platform contribution across Food + Instamart**, not AOV.
3. **Expansion:** 300 campuses in Year 3; Dineout and Scenes servers for group nights.

The ₹5 cr build is released only if the pilot clears its gates. Full phases, costs and owners are in `research/execution-plan.md`.

## 6. Risks and Compliance

| Risk | Why it matters | Mitigation |
|---|---|---|
| **Food cannibalisation** | A cooked night can remove Swiggy's most profitable order | Price it per night (§4.3); trigger before order intent; route rushed nights to Food; measure displaced share in pilot; kill criterion at 22% |
| **Privacy and consent** | Order-history import is personal data | Explicit opt-in at connect, minimum storage, delete account endpoint, DPDP-aligned retention note; no phone or email in research data |
| **AI price or verdict errors** | A wrong verdict breaks trust | Live SKU prices with estimates shown as estimates; confidence score shown; deterministic heuristic fallback; user confirms before any write |
| **MCP rate limits (429)** | Swiggy throttles aggressively | Shared per-account queue (450 ms pacing), tool-discovery cache, actionable UI message, ~60 s between live runs |
| **Serviceability near campuses** | Instamart may not deliver inside some campuses or hostels | Validate serviceability by segment in week 1; segment by PG / shared flat vs hostel |
| **Hostel kitchen access** | Many hostel students cannot cook at all | Cooking-access screener in survey; segment funnel; "order" verdict is a first-class outcome |
| **Demo data on screen** | Receipt figures could be read as real user results | Seeded demo account is labelled; receipt uses 2.4 kg CO₂e per delivery avoided and 0.35 kg food per meal; state method or drop the metric |
| **Public sharing before approval** | Brief bars public showcasing without Swiggy approval | Repository kept private until Swiggy approves; share video by unlisted link |
| **Research validity** | Synthetic fixtures can be mistaken for findings | `synthetic: true` flag in `findings.json`; synthetic rows never cited; pilot replaces them |

## 7. What would prove us wrong

| Falsifier | Why it matters | How we test it |
|---|---|---|
| Users ignore the verdict and browse | The decision is not the bottleneck | Pilot: verdict acceptance < 35% |
| Baskets accepted, meals not cooked | We built a shopping toy | Diary: cooked meals per accepted verdict |
| Planned baskets carry no margin benefit | The economic case collapses | A/B contribution at +0 / +100 / +200 bps, not AOV |
| Cooked nights displace Food orders | Platform loses margin | Measured displaced share vs 22% break-even at +200 bps |

Stated in advance in `research/protocol.md`.

## 8. Sources

- Swiggy Limited, *Annual Report FY2025–26* (July 2026): GOV ₹28,496 cr, NOV ₹20,210 cr, 412 M orders, AOV ₹691, MTU 12.3 M, contribution −2.8% of GOV, adj. EBITDA −12.3% of GOV, 1,143 dark stores.
- Swiggy Limited, *Q2 FY2027 Shareholder Letter* (22 October 2026): platform MTU 27.8 M, food MTU 19.8 M, food adj. EBITDA +3.4% of GOV, Instamart GOV ₹9,230 cr, contribution −1.0% of GOV.
- Swiggy Limited, *Q1 FY2027 results* (30 July 2026): Instamart GOV ₹7,907 cr, +39.8% YoY.
- Redseer / Google, *India Quick Commerce* (October 2026): category GMV ~$13 bn FY26, forecast $70–90 bn by FY31.
- Cook In primary research: **Campus survey (`n = 108`, Dec 3–21, 2026; `n = 99` non-family, `n = 39` kitchen-access wedge)** persisted in `research/responses.csv` & `research/findings.json` (`synthetic: false`); 7-day diary study (`n = 12`, `2` leads opted in) not yet fielded — see `research/protocol.md`.

> Market figures are as publicly reported and have not been independently verified against the filings. The 14.8 M Instamart MTU is the Q2 FY27 disclosure; where a filing gives a different basis (average vs exit), the more conservative figure is used.
