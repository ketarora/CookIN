# Cook In — Rules

## Code Quality & Maintainability
- No file over ~300 lines without a clear reason (a large generated file, e.g., migrations, is fine — a 300-line component usually means it should be split)
- No business logic inside UI components. Screens call hooks/services; hooks/services hold logic. Keep components dumb and testable.
- Every async action must handle loading, error, and empty states explicitly — not just the happy path. This applies to every screen listed in PRD §5.
- No silent failures. A caught error either surfaces to the user (toast/inline message) or gets logged with enough context to debug — never both-silent.
- Every exported function/component gets a one-line doc comment describing intent, not restating the name.
- Prefer explicit types over `any` (TypeScript throughout, both client and server).

## Security
- All user input validated server-side (never trust client validation alone) — use a schema validator (zod/class-validator) on every endpoint.
- Auth required on every endpoint except explicitly public ones (recipe browsing without personalization, public articles) — default closed, not default open.
- No secrets in git. Environment variables via `.env` (gitignored) + a documented `.env.example`.
- Rate-limit auth and fridge-scan endpoints (see ARCHITECTURE.md §5).
- Passwords hashed with bcrypt/argon2, never logged, never returned in any API response.
- User can request full account + data deletion; this must actually cascade-delete, not soft-flag-and-forget.

## Design Tokens (do not deviate without a written reason)
| Token | Value |
|---|---|
| Primary / Coral | `#FC5D4B` |
| Surface | `#F5F5F5` |
| Secondary text | `#878787` |
| Accent (positive/streak) | `#CBF263` |
| Primary text | `#454545` |
| Typography | Nunito Sans |

- Primary actions: full-width coral button, bottom of screen
- Secondary/skip actions: plain text link, never a competing button
- Illustration style: flat line-art, coral/pink tones, used for empty states and education — not stock photography, not generic AI-gradient blobs
- Do not introduce "healthy = green/clinical" visual tropes (soft blues, clinical dashboards as default view) — this app's whole visual thesis is warmth over sterility

## Design Reviews
Every new screen must pass, before merge:
1. **States check** — loading, empty, error, and success all designed, not just success
2. **Consistency check** — matches token table above exactly, no ad hoc colors/fonts
3. **Accessibility check** — legible at arm's length (kitchen-use context), sufficient contrast on coral-on-white
4. **Core-loop check** — does this screen support or dilute the fridge-scan → recipe → cook loop? If it dilutes it, reconsider its placement.

## Process
- Every architectural decision that deviates from ARCHITECTURE.md gets written down in MEMORY.md with reasoning, not just implemented silently.
- If a new feature request conflicts with a documented decision, stop and flag the conflict to the human before proceeding — don't guess which one wins.
