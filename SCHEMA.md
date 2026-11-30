# Cook In — Data Model

Postgres. All tables have `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `created_at`, `updated_at` unless noted. Soft-delete via `deleted_at TIMESTAMPTZ NULL` on user-facing tables (users, recipes, plans) — hard delete only on explicit account-deletion requests, per privacy requirement.

## users
| column | type | notes |
|---|---|---|
| email | citext unique | |
| password_hash | text | never store plaintext, bcrypt/argon2 |
| display_name | text | |
| segment | enum('beginner','hustler','health_enthusiast') | self-selected or inferred from onboarding, used for content personalization only — never gate features by it |
| onboarding_completed_at | timestamptz nullable | |

## communities
Preset tags shown at onboarding (Everyday Healthy, Gluten Free Favorites, etc.)
| column | type |
|---|---|
| name | text |
| slug | text unique |

## user_communities (join table)
| user_id | FK users |
| community_id | FK communities |

## stock_items
User's current fridge/pantry contents.
| column | type | notes |
|---|---|---|
| user_id | FK users | |
| ingredient_id | FK ingredients | |
| quantity | numeric nullable | |
| unit | text nullable | |
| status | enum('available','to_buy') | |
| source | enum('scan','manual') | for tracking recognition accuracy over time |
| confidence | numeric nullable | null if manual entry |

## ingredients
Canonical ingredient catalog, backs both stock_items and recipe_ingredients.
| column | type |
|---|---|
| name | text unique |
| category | text | (Fruits & Vegetables, Dairy & Eggs, Meat & Seafood, etc.) |

## recipes
| column | type | notes |
|---|---|---|
| title | text | |
| cuisine | text | Indian, Italian, etc. |
| diet_tags | text[] | vegetarian, gluten_free, etc. |
| prep_time_minutes | int | shown separately from cook time per source design |
| cook_time_minutes | int | |
| servings | int | |
| hero_image_url | text | |
| calories_per_serving | numeric | |
| protein_g | numeric | |
| carbs_g | numeric | |
| fat_g | numeric | |
| fiber_g | numeric | |
| sodium_mg | numeric | |

## recipe_ingredients (join table)
| recipe_id | FK recipes |
| ingredient_id | FK ingredients |
| quantity | numeric |
| unit | text |
| is_optional | boolean | for alternative binding agents etc. |

## recipe_steps
| recipe_id | FK recipes |
| step_number | int |
| instruction | text |
| audio_url | text nullable |

## meal_plans
| user_id | FK users |
| plan_type | text | e.g. "7_day_balanced", "detox" — matches onboarding preset options |
| started_at | date |
| active | boolean |

## meal_plan_entries
| plan_id | FK meal_plans |
| recipe_id | FK recipes |
| scheduled_date | date |
| meal_slot | enum('breakfast','lunch','dinner','snack') |
| status | enum('pending','in_progress','completed','skipped') |

## cook_sessions
Tracks in-progress cook-mode state (for "resume" functionality).
| user_id | FK users |
| recipe_id | FK recipes |
| current_step | int |
| started_at | timestamptz |
| completed_at | timestamptz nullable |
| liked | boolean nullable | maps to the "Did you like it? Yes/No" post-cook prompt |

## activity_logs
Backs the daily/weekly/monthly track view and the heatmap.
| user_id | FK users |
| log_date | date |
| meals_logged | int |
| calories_consumed | numeric |
| is_healthy_day | boolean | drives the healthy/unhealthy heatmap coloring |

Unique constraint on `(user_id, log_date)` — one row per user per day, updated incrementally as meals are logged.

## articles
| title | text |
| body | text | markdown or rich text |
| cover_image_url | text |
| published_at | timestamptz |

## shopping_list_items
| user_id | FK users |
| ingredient_id | FK ingredients |
| quantity | numeric nullable |
| added_from | enum('recipe_gap','manual') | tracks whether it came from "missing ingredients" on a recipe detail screen |
| purchased | boolean default false |

---

## Indexing notes
- `stock_items(user_id, status)` — hot path for stocklist screen
- `recipes` needs a search index (Postgres full-text `tsvector` on title, or defer to a search service like Meilisearch/Typesense if recipe volume grows past a few thousand)
- `activity_logs(user_id, log_date)` unique index doubles as the lookup index for the calendar heatmap query

## Migration strategy
Use a migration tool (Prisma Migrate or node-pg-migrate) from day one — no hand-run SQL against production. Every schema change ships as a reviewed migration file, not a manual ALTER TABLE.
