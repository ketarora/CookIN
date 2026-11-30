# Cook In — Business Case

Companion to `_deck/submission-deck.html` (5-slide submission deck) and `_deck/deck.html` (extended 14-slide appendix). Every number here is either taken from a cited public filing or computed from a stated assumption. The model is reproducible: see `research/model.mjs`.

---

## 1. The premise

Swiggy's grocery business is growing faster than it is earning. Instamart's gross order value reached **₹28,496 crore in FY2025–26**, up 94.1% year on year, with monthly transacting users up 73.7% to 12.3 million. At the same time contribution margin sat at **−2.8% of GOV** and adjusted EBITDA at **−12.3% of GOV**.

By Q2 FY2027 that had improved to **−1.0% of GOV**, but it is still negative, while the food delivery business earns **+3.4% of GOV** in adjusted EBITDA. The platform now serves 27.8 million monthly transacting users, of whom 19.8 million use food delivery and 14.8 million use Instamart.

The strategic read: Instamart has bought users and is now buying margin. Both levers left are **basket size** and **frequency** — not more acquisition.

## 2. Why baskets stay small

Quick commerce is structurally a top-up channel. The user opens the app with a craving or a single missing ingredient already chosen, so the basket is capped by the size of that intent. Cheap entry orders are exactly the ones that lose money: low value, high fulfilment cost per rupee, perishable mix.

Average order value did rise 34.4% year on year to **₹691**, which shows the category can move — but it moved through assortment expansion (more non-grocery), not through a change in *why* people open the app.

## 3. The mechanism

Cook In inserts a planning layer upstream of the order:

1. Read the pantry (imported from the user's own Instamart order history via MCP `get_orders`).
2. Decide: cook tonight, or order. One verdict, with a confidence score and reasoning.
3. Price the gap: each missing ingredient resolved to a live Instamart SKU.
4. One-tap basket with the real bill shown before checkout.
5. Receipt: meals cooked, rupees saved, deliveries avoided.

The claim under test is narrow and falsifiable: **a planned basket is larger and carries better contribution than a top-up basket placed by the same user.**

## 4. The model

### Base assumptions (Year 1)

| Input | Value | Source / rationale |
|---|---|---|
| Instamart MTU | 14.8 M | Q2 FY27 disclosures |
| Annualised Instamart GOV | ₹36,920 cr | Q2 FY27 GOV ₹9,230 cr × 4 |
| Orders per user per month | 2.8 | FY26: 412 M orders ÷ 12 ÷ 12.3 M MTU |
| Average order value | ₹691 | FY26 annual report |
| Current contribution margin | −1.0% of GOV | Q2 FY27 |
| Engaged cohort | 1.5% of MTU = 222,000 | Conservative penetration of an in-app module |
| Frequency lift | 2.8 → 3.4 orders/month (+21%) | Planning removes "skip" events |
| AOV lift | ₹691 → ₹774 (+12%) | Planned week vs single-ingredient top-up |
| Contribution on planned baskets | +1.0% of GOV | +200 bps from mix and utilisation |

### Cohort arithmetic

```
Before:  222,000 × 2.8 × ₹691  = ₹42.95 cr GOV / month   →  −₹0.43 cr contribution
After:   222,000 × 3.4 × ₹774  = ₹58.42 cr GOV / month   →  +₹0.58 cr contribution
Incremental GOV                  = ₹15.47 cr / month
Annualised incremental GOV       = ₹185.6 cr
Incremental contribution / month = +₹1.01 cr   (₹0.58 cr gained, ₹0.43 cr loss removed)
Annual contribution improvement  = ₹12.2 cr
```

The contribution figure is the *improvement*, not the margin on the extra GOV alone: the cohort moves from −₹0.43 cr to +₹0.58 cr a month.

### Scenarios

| Scenario | Adoption | Cohort | Annual contribution improvement |
|---|---|---|---|
| Conservative | 0.5% | 74,000 | ₹4.1 cr |
| **Base** | **1.5%** | **222,000** | **₹12.2 cr** |
| Scale (Year 3) | 5.0% | 740,000 | ₹40.6 cr |

Build cost is roughly **₹5 crore** (a 4–6 person team for two quarters). At base case the programme pays back in **4.9 months**.

## 5. The number that actually matters

The cohort is not the prize. Every **100 basis points** of contribution across the whole Instamart book is worth:

```
₹36,920 cr annualised GOV × 1.0% = ₹369 cr of annual contribution
```

That is exactly the distance between −1.0% and roughly break-even. The cohort is the experiment that earns the right to attempt it.

## 6. Why Swiggy specifically

- **One app, three intents.** 27.8 M platform MTU with 19.8 M food and 14.8 M grocery users. The same person can cook tonight and order Friday — a standalone recipe app cannot route the order.
- **Data nobody else has.** Order history is the best pantry on the market. Competitors ask users to type their fridge; Swiggy already knows it.
- **The counterfactual is already ours.** When the plan fails today the user orders from Swiggy anyway. Cook In captures the *successful* plan and the *failed* one, instead of losing the first to a recipe app.

## 7. What would prove us wrong

| Falsifier | Why it matters | How we test it |
|---|---|---|
| Users ignore the verdict and browse | The decision is not the bottleneck | Diary study: % of sessions where the verdict is accepted |
| Baskets accepted, meals not cooked | We built a shopping toy | Diary study: meals cooked from a verdict |
| Planned baskets carry no margin benefit | The whole economic case collapses | A/B contribution, not AOV |

These are stated in advance in `research/protocol.md`.

## 8. Sources

- Swiggy Limited, *Annual Report FY2025–26* (July 2026): GOV ₹28,496 cr, NOV ₹20,210 cr, 412 M orders, AOV ₹691, MTU 12.3 M, contribution −2.8%, adj. EBITDA −12.3%, 1,143 dark stores.
- Swiggy Limited, *Q2 FY2027 Shareholder Letter* (22 October 2026): platform MTU 27.8 M, food MTU 19.8 M, food adj. EBITDA 3.4% of GOV, Instamart GOV ₹9,230 cr, contribution −1.0% of GOV.
- Swiggy Limited, *Q1 FY2027 results* (30 July 2026): Instamart GOV ₹7,907 cr, +39.8% YoY.
- Redseer / Google, *India Quick Commerce* (October 2026): category GMV ~$13 bn FY26, forecast $70–90 bn by FY31.
- Cook In primary research baseline: n=20 interviews, ages 20–30 (re-validation design in `research/`).

> Figures are as publicly reported. The 14.8 M Instamart MTU is the Q2 FY27 disclosure cited by Inc42 (October 2026); where a filing gives a different basis (average vs exit), the more conservative figure is used.
