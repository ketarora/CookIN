# Cook In — Product Requirements Document
**Version 1.0 | Mobile App (iOS + Android)**
**Source design reference:** "Cook in | UI UX" case study (Behance, ketarora et al., Mar 2025)

---

## 1. Vision & Mission

**Vision:** Make cooking a first healthy meal feel achievable, not intimidating, for someone who has never really had to feed themselves before.

**Mission:** Turn "I don't know where to start" into "I made two home-cooked meals today" — by meeting users where they actually are (their fridge, their schedule, their skill level) instead of asking them to adopt a whole new diet philosophy on day one.

This is deliberately **not** positioned as a general nutrition/calorie-tracking app (that space is owned by HealthifyMe, MyFitnessPal, Cronometer). Cook In's wedge is narrower and more defensible: **first-time home cooks, specifically young adults who just moved away from family for work/study**, who need a low-friction on-ramp more than they need macro tracking.

---

## 2. Problem Statement

> Busy individuals struggle to maintain a healthy diet because meal preparation feels time-consuming and overwhelming. Without accessible guidance on when, where, and how to cook nutritious meals, their motivation fades, leading to reliance on unhealthy alternatives.

Supporting research (from original case study, n=20 interviews, target age 20–30):
- 90% recognize the importance of eating healthy but don't know where to start
- 75% struggle with time management for meal prep
- 4:5 rely on social media for food choices over nutritional knowledge
- 3:5 default to junk food or skip meals when they fail to plan/cook
- 60% believe eating healthy is expensive
- 80% believe easy accessibility to junk food drives its own consumption

**Root causes identified (not just "no time"):** low foundational cooking knowledge, budget anxiety, trend-driven (not needs-driven) food choices, boredom/repetition in "healthy" recipes, and lack of portion/nutrition literacy.

---

## 3. Target Users & Personas

### Primary segment: **The Beginners** (primary build target)
People who *want* to eat better but have no starting point — limited time, low cooking confidence, budget-conscious, easily influenced by food trends, prone to skipping meals.

**Primary persona — Isha, 23**
Data analyst intern, Bangalore. Rushed mornings, too tired to cook on weeknights, only real cooking time is on weekends.
- **Needs:** quick/convenient options for tight schedules; tasty-yet-healthy food on a budget; nutrient-rich choices; simple written recipes she can actually follow
- **Frustrations:** skips breakfast due to schedule pressure; budget pushes her toward cheap unhealthy food; trend- and social-circle-influenced food choices
- **Quote:** *"I am too rushed in the morning to eat a healthy breakfast."*

### Secondary segment: **The Hustlers**
Already trying to eat better but inconsistent — busy schedules, low motivation on hard days, over-reliant on convenience/junk when the plan breaks down, struggle to find new recipes.

### Tertiary segment (not primary build target, but should not be alienated): **Health Enthusiasts**
Already committed and willing to spend time/money, but bored by repetition and want portion/nutrition tracking precision.

**Design implication:** Build for Beginners first. Hustlers overlap heavily with Beginner needs (both need help fitting meals into a schedule). Health Enthusiasts are a stretch-goal segment for v2+ (advanced tracking, macro precision) — do not let their needs dilute the v1 experience.

---

## 4. Core Value Proposition / Differentiator

The one mechanic worth protecting fiercely: **"What's in your fridge? Let's cook."**
Scan or manually log what's already in stock → get recipes that use it → reduce the "I have nothing to cook, might as well order in" failure mode. This is the feature most competitors don't nail, and it directly targets the Beginner's real blocker (not knowing where to start with what they already have).

Everything else (meal plans, tracking, education) supports this core loop but should not overshadow it.

---

## 5. Feature Set (derived from the original design flows)

### 5.1 Onboarding
- Value-prop carousel: "Make Quick" / "Easy and" / "Healthy food" (3 screens, food-forward imagery)
- Community selection: user picks from preset interest tags (Everyday Healthy, Gluten Free Favorites, Desserts from World, On the Way Bites, Salad Saga, Fuel for Gains, Dairy Free Clan)
- Plan selection: preset starter plans (Everyday regional, 7-day regular balanced, Everyday protein packed, 7-day detox, Balance deficient nutrients)
- Both steps skippable — never force commitment before value is shown

### 5.2 Home / Inspire
- Personal greeting + search bar ("search for 'Italian healthy'")
- Progress nudge banner ("Congratulations! You've made healthy meals for 3 days" style streak reinforcement)
- "Explore community recipes" horizontal feed
- **"What's in your fridge? Let's cook"** — primary CTA, scan or manual entry
- "Recipes to replace your daily junk" — direct junk-food-alternative framing (ties back to brand positioning)
- Ingredient search bar as secondary discovery path

### 5.3 Fridge Scan / Stocklist
- Camera scan of fridge/pantry contents (photo-based ingredient detection)
- Resulting stocklist grouped by category (Fruits & Vegetables, Dairy & Eggs, Meat & Seafood, etc.), each with quantity and a checkbox for "available" vs "to buy"
- Two actions from stocklist: "Add to list" (shopping) or "Find Recipes" (recipe matching against what's available)

### 5.4 Discover
- Recipe search with filters: cuisine (Indian, etc.), diet type, and time (e.g., "10 min")
- "Choose from available ingredients" filter — ties discovery back to the stocklist
- "Today's Pick for you" curated grid (image-forward recipe cards)

### 5.5 Recipe Detail / Evaluate
- Recipe hero image, prep/cook time split explicitly (separates "prep" from "active cook" time — a real, useful distinction most recipe apps skip)
- Full ingredient list with alternatives noted inline (e.g., binding agent options)
- **Nutrients panel**: calories, fat breakdown, sodium, carbs, fiber, protein — labeled per serving
- Actions: "Schedule for later" (adds to meal plan) or "Start Making" (enters cook mode)
- Missing ingredients can be added directly to shop list from this screen

### 5.6 Meal Prep / Plan
- "Plan your meal" view: shows active diet plan (e.g., "7-day balanced diet plan"), today's breakfast/lunch/dinner, and forward view into tomorrow
- Meal-prep reminder concept: nudge sent at night so users prep ahead rather than scrambling same-day
- "Resume" state for partially-completed meal prep

### 5.7 Cooking Mode
- Step-by-step instructions, one step at a time (e.g., "Step 8/8: Roast on tawa")
- Optional audio narration toggle (hands-free cooking support — genuinely useful, keep this)
- "Finish Recipe" → completion celebration screen ("Cooked! Yay! You're one step forward to your goal")
- Post-cook feedback: "Log your progress" + simple binary "Did you like it? Yes/No" (lightweight, not a 5-star fatigue-inducing rating ask)

### 5.8 Track & Log
- Daily view: meals logged today (e.g., "3/4 meals logged"), running calorie count with remaining budget shown as a ring
- Toggle between daily / weekly / monthly views
- Monthly log rendered as a **calendar heatmap** — healthy vs. unhealthy days color-coded (this is a strong, low-effort motivational visualization; keep it)

### 5.9 Educate
- Short-form articles feed ("What makes a diet actually healthy?", "How to Eat for a Long and Healthy Life")
- Articles use plain-language nutrition myth-busting (e.g., "healthy eating is often misunderstood as only eating green") — directly reinforces the brand's core positioning claim
- CTA at end of articles routes back into recipe discovery ("Find Healthy Recipes")

### 5.10 Navigation
Bottom tab bar, 4 items observed across screens: **Home, Search, Meal Plan/List, Menu/More**.

---

## 6. Design System (extracted from source, do not deviate without reason)

| Token | Value | Stated Rationale |
|---|---|---|
| Primary (Coral/Orange) | `#FC5D4B` | Orange drives appetite/hunger and deliberately breaks the "healthy = green" stereotype |
| Surface (Light Gray) | `#F5F5F5` | Neutral background |
| Secondary Gray | `#878787` | Secondary text/icons |
| Accent (Lime) | `#CBF263` | Used sparingly for positive/streak states |
| Text/Dark | `#454545` | Primary text color, not pure black (softer contrast) |

- **Typography:** Nunito Sans — rounded terminals, friendly/approachable, good legibility at small sizes for recipe steps
- **Illustration style:** flat, minimal line-art human figures in coral/pink tones for empty states and educational moments — reinforces "a friend helping you," not a clinical tracking tool
- **Component patterns:** white card surfaces, rounded corners, red/coral primary buttons full-width at bottom of screens, secondary "Skip" as plain text link (never hidden or de-emphasized to the point of dark-pattern)
- **Logo:** lowercase wordmark, italic "in" — casual, not corporate

**Design principle to preserve:** the brand explicitly avoids "healthy = green/clinical." Any UI evolution should keep warmth (coral, rounded, illustrated) over sterile health-app conventions (clinical blues/greens, hard data dashboards as the default view).

---

## 7. Functional Requirements

| ID | Requirement |
|---|---|
| FR-1 | User can complete onboarding (or skip) and land on a personalized home feed |
| FR-2 | User can scan or manually enter fridge/pantry contents to generate a stocklist |
| FR-3 | User can search/filter recipes by cuisine, time, diet type, and "what I already have" |
| FR-4 | User can view full nutrition breakdown per recipe before committing to cook |
| FR-5 | User can schedule a recipe into a meal plan for today/tomorrow/future days |
| FR-6 | User can enter a distraction-free, step-by-step cook mode with optional audio |
| FR-7 | User can log completed meals and see daily/weekly/monthly progress, including a visual streak/heatmap |
| FR-8 | User can browse short educational nutrition content |
| FR-9 | User can maintain and edit a running shopping list generated from missing ingredients |
| FR-10 | User can join topical "communities" (diet-style tags) shown as personalized content filters |

---

## 8. Non-Functional Requirements

- **Performance:** recipe images and cook-mode screens must remain responsive on low/mid-range Android devices (majority of target segment in India uses budget Android hardware) — this affects image loading strategy and animation budget
- **Offline resilience:** cook mode (step-by-step + already-loaded recipe) should degrade gracefully with poor connectivity — a user standing at a stove with spotty wifi is a first-class scenario, not an edge case
- **Accessibility:** legible type sizes for kitchen use (arm's length reading), sufficient contrast on coral-on-white CTAs, audio narration option in cook mode doubles as an accessibility feature
- **Data privacy:** fridge-scan photos and any dietary/health data logged (weight, nutrition targets if added later) must be treated as sensitive personal data with clear consent and deletion controls
- **Empty/error states:** every list-based screen (stocklist, discover, log) needs designed empty and error states — not just happy-path screens, since the original deck does not show these and they're a common source of "looks great, falls apart" criticism

---

## 9. Success Metrics

Given the core problem is behavior change, not just engagement, metrics should track actual cooking behavior, not vanity engagement:

- **Primary:** % of active users logging ≥2 home-cooked meals/day within first 30 days (mirrors the case study's own success framing for Isha)
- **Activation:** % of new users who complete a first fridge scan + cook a recipe within 7 days
- **Retention:** Week 4 retention of Beginner-segment users specifically (this is the hardest segment to retain — the case study says so directly)
- **Core loop health:** ratio of "fridge scan → recipe cooked" completions vs. scans that go nowhere
- Secondary: streak length distribution, article read-through rate, community tag adoption rate

---

## 10. MVP Scope vs. Later Phases

**MVP (v1):**
Onboarding → Home feed → Fridge scan/stocklist → Discover + filters → Recipe detail with nutrition → Cook mode → Basic daily/weekly log

**Phase 2:**
Meal-plan scheduling (7-day plans), monthly heatmap log, community tags as real personalization (not just onboarding decoration), educational articles

**Phase 3 (only if Health Enthusiast segment becomes a real priority):**
Macro-level nutrition tracking, portion-precision tools, integrations with fitness trackers, social/friend-based accountability features

**Explicitly out of scope for v1:** grocery delivery integration, social feed/comments, gamified badges beyond simple streaks, multi-language support beyond English/Hindi.

---

## 11. Competitive Landscape (honest framing)

| Competitor | Overlap | Where Cook In differs |
|---|---|---|
| HealthifyMe | Indian market, nutrition tracking, recipes | HealthifyMe is tracking-first and coach-driven; Cook In is cooking-onramp-first for total beginners |
| MyFitnessPal | Calorie/macro tracking | Global, not India-specific, no fridge-to-recipe loop |
| Yuka / Cronometer | Nutrition transparency | Product-scanning focused, not recipe/cooking focused |

**Honest read:** Cook In's defensible niche is the **fridge-to-recipe loop for cooking beginners**, not general nutrition tracking. Positioning and marketing should lead with that, not with feature parity claims against incumbents.

---

## 12. Risks

- **Fridge-scan accuracy** is the single highest technical risk — if ingredient detection is unreliable, the core differentiator fails and the app degrades into "yet another recipe app." Budget for a strong manual-entry fallback from day one, not as an afterthought.
- **Retention risk for the Beginner segment specifically** — the case study itself notes Beginners are "the hardest to crack." Early habit-formation design (reminders, streaks, low-effort logging) matters more here than for other segments.
- **Content/recipe supply** — nutrition data accuracy and recipe volume/quality are ongoing content-ops costs, not one-time build costs.

---

## 13. Suggested Technical Direction (mobile)

- **Framework:** React Native (Expo) for iOS + Android from one codebase — reasonable given team size implied by original project scope
- **Backend:** Node/Postgres or Firebase for MVP speed; revisit for Phase 2 if nutrition-data complexity grows
- **Image recognition (fridge scan):** start with a third-party food/ingredient recognition API rather than training a custom model — de-risks the highest-uncertainty feature for MVP
- **Nutrition data:** license or integrate an existing nutrition database (e.g., USDA-equivalent or Indian food composition tables) rather than hand-authoring per recipe
