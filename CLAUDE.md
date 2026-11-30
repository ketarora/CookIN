# Cook In — Repository Index

Read in this order before touching code:
1. `PRD.md` — what we're building and why
2. `ARCHITECTURE.md` — system design, stack, service boundaries
3. `SCHEMA.md` — data model
4. `RULES.md` — engineering + code quality laws, non-negotiable
5. `MEMORY.md` — decisions already made; do not silently reverse them

## Non-negotiables
- Match the Cook In visual system exactly (see RULES.md §Design Tokens). Do not substitute default/generic component styling.
- Every endpoint that touches user data needs auth + input validation. No exceptions for "MVP speed."
- If a new requirement conflicts with something in MEMORY.md, stop and flag it — don't overwrite silently.
- Prefer boring, readable code over clever code. Optimize for the next person reading this in six months, not for line count.
