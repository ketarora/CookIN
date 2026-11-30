# Cook In — Architecture

## 1. Stack

**Client:** React Native (Expo, managed workflow for MVP speed; eject only if a native module forces it)
**Backend:** Node.js (NestJS or Express+TypeScript — NestJS preferred once >1 developer touches this, for enforced module boundaries)
**Database:** PostgreSQL (relational data — users, recipes, plans, logs — has real relationships; don't reach for a document DB by default)
**File storage:** S3-compatible bucket for user-uploaded fridge photos and recipe images (Cloudflare R2 or AWS S3)
**Auth:** JWT access + refresh token pair, refresh token httpOnly-equivalent (secure storage on device via Expo SecureStore, not AsyncStorage)
**Image/ingredient recognition:** third-party API (e.g., LogMeal, Foodvisor, or Clarifai food model) behind an internal `RecognitionService` interface — never call the vendor SDK directly from route handlers, so the vendor can be swapped without touching business logic
**Push notifications:** Expo Notifications for meal-prep reminders and streak nudges

## 2. Service Boundaries

```
client (React Native)
   |
   v
API Gateway (single NestJS app for MVP — do not over-split into microservices at this scale)
   |
   +-- AuthModule        (signup/login/refresh/session)
   +-- UserModule        (profile, community tags, preferences)
   +-- StockModule        (fridge scan intake, stocklist CRUD)
   +-- RecipeModule       (search, filter, detail, nutrition lookup)
   +-- PlanModule         (meal plan scheduling, "resume" state)
   +-- CookModule         (cook-mode session state, step progress)
   +-- LogModule          (daily/weekly/monthly tracking, streaks)
   +-- ContentModule       (educational articles)
   |
   +-- RecognitionService (wraps third-party food-recognition API)
   +-- NutritionService    (wraps nutrition database lookups)
```

**Why a modular monolith, not microservices:** at this scale (MVP, small team), microservices add operational overhead (deployment, network calls, distributed debugging) without a corresponding benefit. Split into services only when a specific module has independent scaling needs (e.g., RecognitionService if image processing load grows disproportionately) — that's a Phase 2+ decision, not a v1 default.

## 3. Core Data Flow: Fridge Scan → Recipe

1. Client captures photo → uploads to storage, gets back an object URL
2. Client calls `POST /stock/scan` with the URL
3. `StockModule` calls `RecognitionService`, which hits the vendor API and normalizes the response into `{ ingredient_name, confidence, quantity_guess }[]`
4. Low-confidence detections are surfaced to the user for manual confirmation/edit — **never silently trust a low-confidence detection**, since a wrong ingredient list breaks user trust in the core feature
5. Confirmed items get upserted into the user's `stock_items` table
6. `RecipeModule` exposes `GET /recipes?match_stock=true` which joins against the user's current stock to rank recipes by ingredient overlap

## 4. Caching & Performance

- Recipe listings and nutrition data are largely static — cache at the API layer (Redis or in-memory LRU for MVP) with a short TTL; invalidate on recipe content updates only
- Recipe images served through a CDN, not directly from the origin bucket
- Cook-mode screens must work with the current recipe already fully loaded client-side before entering cook mode — do not require network round-trips per step (see RULES.md offline requirement)

## 5. Security Boundaries

- All fridge-scan photos and any future health/dietary data are treated as sensitive personal data: encrypted at rest, access-scoped to the owning user only, deletable on request (support account deletion → cascading data purge, not just a soft flag)
- Rate-limit `/stock/scan` and auth endpoints specifically — image upload + recognition endpoints are the most expensive and most abuse-prone
- No secrets, API keys, or vendor credentials in client code — all third-party recognition/nutrition API calls happen server-side only

## 6. Observability

- Structured logging (not console.log) on every module boundary — log request id, user id (hashed if needed for privacy), and outcome, not payload contents
- Track recognition confidence distribution over time — this is the leading indicator for the "is the core feature actually working" question, and should be visible on a dashboard, not buried in logs

## 7. Deployment

- MVP: single backend deploy target (Render, Railway, or Fly.io — pick one, don't over-architect for multi-region at this stage), managed Postgres, S3-compatible storage
- Mobile: Expo EAS Build for iOS/Android binaries, OTA updates via Expo Updates for non-native-code changes
