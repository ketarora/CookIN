# Validation Protocol — Cook In

**Version 1.0 · locked before data collection**

The point of this document is that it exists *before* the results. Anything changed after data collection must be logged in §6 with a date and a reason.

---

## 1. What we are testing

One assumption carries the whole business case:

> **A student will accept a verdict about tonight's meal, and that verdict produces a basket and a cooked meal.**

Everything else — pantry import, receipts, savings — is supporting cast. If this assumption fails, Cook In is a recipe browser with better typography.

## 2. Study 1 — Campus survey

| | |
|---|---|
| Design | Cross-sectional, self-report |
| Population | Students aged 20–26 in hostel / PG / shared kitchen |
| Recruitment | In person on campus, plus one hostel WhatsApp group per block |
| Target n | 60 (minimum 50 for reporting) |
| Instrument | `research/survey.md` |
| Duration | 5 days |
| Incentive | None. A ₹50 coupon skews the sample. |

**Primary hypothesis:** ≥55% report ≥2 occasions in the last 7 days where they wanted to cook but ordered instead.

**Secondary hypotheses:** median weekly delivery spend ≥ ₹600; median usefulness of a cook-tonight verdict ≥ 4/5; ≥40% would accept a one-tap basket.

**Pre-registered failure:** if the primary hypothesis is below 55%, report it. The follow-on argument becomes "the problem is real but the decision is not the bottleneck", and the solution section must change.

## 3. Study 2 — Seven-day diary

| | |
|---|---|
| Design | Within-subject, instrumented prototype |
| Participants | 12, drawn from survey respondents who scored C1 ≥ 4 |
| Duration | 7 consecutive days |
| What they do | Open the prototype once a day at dinner time, use it or don't |
| What we record | Verdict shown · verdict accepted · basket accepted · meal cooked (self-report next morning) |
| Incentive | ₹200 on completion, paid regardless of usage |

**Primary hypothesis:** ≥4 of 12 participants cook from a Cook In verdict on 3 or more days.

**Secondary:** basket acceptance rate ≥ 50% of verdicts shown; median time from open to decision ≤ 90 seconds.

**Failure modes and what they mean:**

| Observed | Interpretation |
|---|---|
| Verdict accepted, no meal cooked | We built a shopping toy — fix the cook-mode handoff |
| Verdict ignored, browsing used | The decision is not the bottleneck — the thesis needs rewriting |
| High acceptance, low repeat | The habit does not form in 7 days — extend or redesign the reward loop |

## 4. Study 3 — Recorded live trace

Not a study; evidence. Once live OAuth is completed, record one continuous session:

1. `tools/list` returns the account's real tool set
2. `search_products` returns real SKUs and prices
3. `update_cart` → `view_cart` returns a real bill
4. `checkout` returns a real order reference

Save the trace as `research/live-trace.json` plus a screen recording. If the OTP handshake cannot be completed before submission, this must be stated plainly and the trace section marked *not demonstrated*.

## 5. Analysis

Run `node research/analyze.mjs` against the collected CSVs. It writes `research/findings.json` and prints the headline table used on slide 11. No manual arithmetic, no cherry-picking.

The script reports:
- n, response rate, and any excluded rows **with the exclusion reason**
- each pre-registered hypothesis with pass / fail
- medians rather than means for spend and willingness (they are skewed)
- the diary funnel: verdicts shown → accepted → cooked

## 6. Change log

| Date | Change | Reason |
|---|---|---|
| — | Instrument locked at v1.0 | — |

## 7. Ethics

- No names, emails or phone numbers in the dataset. IDs only.
- Participants can withdraw and have their row deleted at any time.
- The prototype stores no photos from the diary study.
- Findings are shared back with participants who ask.
