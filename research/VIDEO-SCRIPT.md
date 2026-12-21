# Cook In — Final Video Walkthrough Script

**Target duration:** 2:30 – 2:45 minutes (tight, no dead air)
**Target URL:** `https://cookin-qkvs.onrender.com` (or local `http://127.0.0.1:4321`)

---

## Pre-Flight Before Recording (3 Minutes)

1. Wake Render once: open `https://cookin-qkvs.onrender.com/health` in another tab (~40s on cold start) and confirm `"ai": "gemini"` and `"openrouterConfigured": true`.
2. Open `https://cookin-qkvs.onrender.com` in Chrome **393 × 852 (or default desktop centered 390×844 phone canvas)** and press `Ctrl + Shift + R` so the latest build is active.
3. Have a Swiggy test account ready (or clear site data cleanly if showcasing onboarding).
4. Optional backup: open `_deck/Cook-In-Submission-5-Slides.pdf` Slide 1 in a tab if you want a 10s visual intro card.

---

## Shot-by-Shot Script

### 0:00 – 0:20 · Hook & Campus Insight (Slide 1 or `#carousel`)
**On screen:** Onboarding slides (`Pantry first` → `One decision at 6 pm` → `4 Swiggy MCP servers`) or Slide 1.

**Say:**
> "Students don’t skip cooking because they lack recipes — in our 28-student campus survey, 82.6% ran into a cook-vs-order failure this past week, and 88% only have a mess or a kettle. They lack one honest 6 PM decision that respects their time, their budget, and what’s already in the room."

### 0:20 – 0:50 · Pantry Scan via Live Gemini Vision (`#home` → `#stocklist`)
**On screen:** Tap **Your stock** → camera icon → **Scan sample shelf with AI** (or upload a fridge photo) → wait 2s → **Review detected items in stocklist**.

**Say:**
> "Instead of typing 20 ingredients, Cook In populates your kitchen either from Swiggy Instamart order history (`get_orders`) or a 3-second fridge photo sent live to Gemini Vision. Anything under 55% confidence stays unchecked so the student stays in control."

### 0:50 – 1:35 · The Core Moment: Tonight's Call + `<₹100 Gap Cap` (`#fork`)
**On screen:** Open **Beetroot tikki** → **Tonight's call** (`#fork`).
1. First leave `35m std` · `₹200` selected: show the live AI **Cook** verdict, `Why this verdict?` trace, missing items list, and the lime **`Under ₹100 gap cap`** indicator.
2. Then tap **`15m rushed`**: watch the verdict **flip live to Order tonight**.
3. Switch back to `35m std` and tap **Shop on Instamart**.

**Say:**
> "Here’s Tonight’s Call on Beetroot tikki. At 35 minutes and ₹200, Gemini weighs pantry coverage and recommends cooking, pricing only the missing grams against Swiggy. Notice the lime `<₹100 gap cap` badge — in our fieldwork, blind 1-tap checkout only got 6.3% adoption because students fear delivery fees; under ₹100 transparent gap baskets, acceptance jumped 6× to 37.5%. And when tonight is actually 15 minutes rushed? One tap flips the verdict to Order instead, routing directly to Swiggy Food so neither outcome hurts Swiggy’s P&L."

### 1:35 – 2:05 · Live 4-Server Swiggy MCP Hub (`#cart` + `#profile`)
**On screen:** Show `#cart` (`Instamart` / `Swiggy Food` / `Dineout` tabs, transparent fee bill, review sheet — never silent 1-tap checkout). If OTP-connected, show the live cart & `update_cart` trace; if disconnected, point cleanly at **Connect Swiggy (OTP)** + `/profile` showing all 4 Builders Club servers (`62 tools`).

**Say:**
> "Both cook and order land in Swiggy’s real ecosystem: 4 Builders Club MCP servers — Instamart, Food, Dineout, and Scenes — 62 tools discovered live over OAuth 2.1 with PKCE S256 and zero mock transport. Unconnected sessions get a clean connect prompt; connected accounts resolve real dark-store SKUs and require explicit bill confirmation before ordering."

### 2:05 – 2:35 · Closed Habit Loop & Closing Ask (`#cook` → `#track` / `#monthly` → `#receipt`)
**On screen:** Flash Cook Mode (`#cook`) → Monthly Calendar (`#monthly`) → **Monthly Receipt** (`#receipt`) & **Share your month** 9:16 card.

**Say:**
> "Step-by-step cook mode logs finished meals to SQLite, updating the monthly streak calendar and receipt — showing rupees kept and deliveries avoided, turning cooking into verifiable habit proof inside Student Rewards. Built live at `cookin-qkvs.onrender.com`. Give us one surface in Instamart and one quarter to prove the basket."

---

## Pre-Submission Final Checklist (Tonight / Morning of Dec 22)

1. Push / deploy latest commits → wake `https://cookin-qkvs.onrender.com/health` (`"ai": "gemini"`, `"openrouterConfigured": true`).
2. Complete one OTP session on `#fork` / `#cart` (with a serviceable Instamart PIN in Swiggy app) + export screenshots / video.
3. Add 15–30 PG/shared-flat student survey rows (`responses.csv`) + quick diary check-in (`diary.csv`), then run `node research/analyze.mjs`.
4. Confirm `_deck/Cook-In-Submission-5-Slides.pdf` is ≤ 5 slides and opens cleanly.
5. Keep GitHub repository **private** until Swiggy approves public sharing; submit the **unlisted** video link + 5-slide PDF on the FFT 2.0 form.
