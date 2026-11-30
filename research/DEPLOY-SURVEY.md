# Campus Survey Deployment Guide (Google Forms)

**Target:** `n ≥ 60` valid responses (ages 18–26, hostel / PG / shared flat students)
**Sprint Window:** 48–72 hours across 3–4 hostel blocks & student WhatsApp groups
**Instrument Source:** `research/survey.md` (locked v1.0)

---

## 1. Create the Google Form (5 Minutes)

Go to **forms.google.com → Blank form**. Title it:
> **5-Minute Campus Food & Late-Night Ordering Study**
> *Quick anonymous study on how college students decide between cooking and ordering. Takes 90 seconds. No email or phone number collected.*

Settings → Responses: **Turn OFF "Collect email addresses"** (matches ethics protocol).

### Section 1: Screener (Required)
1. **Q1 (`s0_student`)** — Are you currently enrolled in a college or university? *(Multiple choice)*
   - `Yes` → Continue to next question
   - `No` → Go to section **"Submit form"**
2. **Q2 (`age`)** — Your age *(Short answer → Response validation: Number between 17 and 30)*
3. **Q3 (`s3_lives_where`)** — Where do you currently live during term? *(Multiple choice)*
   - `Hostel`
   - `PG`
   - `Shared flat`
   - `Family home` *(keep in dataset; `analyze.mjs` automatically excludes & logs count)*
4. **Q4 (`s3_decider`)** — Who usually decides what you eat on a weekday evening? *(Multiple choice)*
   - `Me` · `Someone else (mess/warden/parent)` · `No fixed pattern`

### Section 2: Current Behaviour
5. **Q5 (`a1_orders_7d`)** — In the last 7 days, how many times did you order food delivery (Swiggy, Zomato, etc.)?
   - `0` · `1–2` · `3–4` · `5–6` · `7+`
6. **Q6 (`a2_weekly_delivery_spend`)** — Roughly how much did you spend on food delivery in the last 7 days (in ₹)?
   - *Best for `analyze.mjs`: Short answer (Whole number, e.g., `750`), OR Multiple choice bands mapped to midpoints (`200`, `450`, `800`, `1250`, `1750`).*
7. **Q7 (`a3_cooked_7d`)** — In the last 7 days, how many meals did you cook yourself?
   - `0` · `1–2` · `3–4` · `5–6` · `7+`
8. **Q8 (`a4_recipe_source`)** — When you cook, where do you usually get the idea/recipe?
   - `Memory/family` · `YouTube` · `Instagram` · `Recipe app` · `Google search` · `I don't really cook`

### Section 3: The Planning Gap
9. **Q9 (`b1_planning_failures_7d`)** — In the last 7 days, how many times did you *want* to cook (or eat healthy) but end up ordering delivery instead?
   - Linear scale or choice: `0`, `1`, `2`, `3`, `4` (label `4` as `4+`)
10. **Q10 (`b2_failure_reason`)** — When that happened, what was the #1 reason?
    - `Didn't know what to make` · `Missing 1–2 ingredients` · `Too tired` · `No time` · `Kitchen was a mess` · `Other`
11. **Q11 (`b3_dinner_clarity`)** — How often do you know what you're having for dinner **before 6 pm**?
    - `Always` · `Most days` · `About half the time` · `Rarely` · `Never`
12. **Q12 (`b4_kitchen_confidence`)** — How confident are you that you could cook a healthy meal tonight with what's in your kitchen right now?
    - Linear scale `1` (Not at all) to `5` (Very confident)
13. **Q13 (`b5_grocery_plan`)** — When you order groceries (Instamart/Blinkit), do you know what meals they are for?
    - `Yes, planned` · `Roughly` · `No, I buy as I go`

### Section 4: Willingness to Delegate (Concept Test)
14. **Q14 (`c1_usefulness`)** — Imagine Swiggy checks what you already bought recently, your clock, and your ₹200 budget — and tells you in 3 seconds: *"Cook X tonight (2 missing items = ₹85 on Instamart)"* or *"Order Y instead."* How useful is that?
    - Linear scale `1` (Useless) to `5` (I'd use it tonight)
15. **Q15 (`c2_one_tap_basket`)** — If it tells you *"Cook this"*, would you want it to add the 2 missing ingredients into your Instamart cart in one tap?
    - `Yes one tap` · `Only if under 100` · `I'd add them myself` · `No`
16. **Q16 (`c3_wtp`)** — Would you pay for a weekly campus meal-planning pack?
    - `Nothing (free with Swiggy One)` · `₹29/mo` · `₹49/mo` · `₹99/mo`
17. **Q17 (`q11_last_time`, optional short paragraph)** — Briefly: the last time you wanted to cook and didn't, what happened?

---

## 2. WhatsApp & Campus Group Copy (Zero-Bias Recruitment)

> Hey folks! Doing a 90-sec anonymous survey for a student food-tech case competition on how hostel/PG/flat students handle weekday dinners (cooking vs ordering).
> No sign-in, no email collected. Takes literally 60 seconds:
> [YOUR GOOGLE FORM LINK]
> Happy to share our final findings back in this group!

---

## 3. How to Hit 60+ Responses in 48 Hours

1. **QR Code Strategy:** Paste the Google Form URL into any free QR generator, print 4 half-page slips, and put them on **mess noticeboards, PG common kitchens, and hostel wing noticeboards** (*"90-sec Campus Dinner Study — Scan to share your honest ordering habits"*).
2. **In-Person 15-Minute Blitz:** Catch 20 students at **hostel tea stalls / night canteens between 9:30–11:00 PM** (literally when the cook-vs-order failure happens!) and have them scan the QR on your phone screen. Takes 45 minutes for 25 responses.
3. **Rule:** Never offer food coupons (`₹50 off`) for filling the survey — it biases towards coupon-hunters (`research/protocol.md §2`).
4. **Diary Recruitment:** From respondents who select `4` or `5` on Q14 and live in a PG/shared flat with induction/stove access, recruit **12 students** into a 7-day WhatsApp check-in group.

---

## 4. Exporting Results Into the Analysis Pipeline

1. In Google Forms → **Responses → View in Sheets → File → Download → CSV**.
2. Rename the exported header row to match:
   `id,age,s3_lives_where,b1_planning_failures_7d,a2_weekly_delivery_spend,c1_usefulness,c2_one_tap_basket,notes`
3. Save as `research/responses.csv`.
4. Run:
   ```bash
   node research/analyze.mjs
   ```
5. Put the real `research/findings.json` numbers directly onto Slide 1 of the submission deck — whether hypotheses pass or fail.

