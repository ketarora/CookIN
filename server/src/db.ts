import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config';
import { seedRecipes } from './seed/recipes';

/**
 * Single SQLite handle for the process. Mirrors SCHEMA.md for the tables this
 * prototype actually exercises; Postgres + Prisma Migrate remains the ship target.
 */
mkdirSync(dirname(config.DATABASE_PATH), { recursive: true });
export const db = new DatabaseSync(config.DATABASE_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL,
    segment TEXT NOT NULL DEFAULT 'beginner',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS refresh_tokens (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    revoked INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS stock_items (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    quantity TEXT,
    unit TEXT,
    category TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'available',
    source TEXT NOT NULL DEFAULT 'manual',
    confidence REAL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS recipes (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    cuisine TEXT NOT NULL,
    diet_tags TEXT NOT NULL,
    meal_type TEXT NOT NULL,
    prep_minutes INTEGER NOT NULL,
    cook_minutes INTEGER NOT NULL,
    servings INTEGER NOT NULL,
    hero_image TEXT NOT NULL,
    calories INTEGER NOT NULL,
    protein_g REAL NOT NULL,
    carbs_g REAL NOT NULL,
    fat_g REAL NOT NULL,
    fiber_g REAL NOT NULL,
    sodium_mg REAL NOT NULL,
    blurb TEXT NOT NULL,
    ingredients TEXT NOT NULL,
    steps TEXT NOT NULL,
    pro_tip TEXT
  );

  CREATE TABLE IF NOT EXISTS meal_plan_entries (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipe_id TEXT NOT NULL,
    scheduled_date TEXT NOT NULL,
    meal_slot TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    log_date TEXT NOT NULL,
    meals_logged INTEGER NOT NULL DEFAULT 0,
    calories_consumed REAL NOT NULL DEFAULT 0,
    healthy INTEGER NOT NULL DEFAULT 0,
    UNIQUE (user_id, log_date)
  );

  CREATE TABLE IF NOT EXISTS shopping_list_items (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    quantity TEXT,
    added_from TEXT NOT NULL DEFAULT 'manual',
    purchased INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS swiggy_orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    order_ref TEXT NOT NULL,
    kind TEXT NOT NULL,
    total REAL NOT NULL,
    items TEXT NOT NULL,
    status TEXT NOT NULL,
    transport TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

db.exec(`
  -- Registered Swiggy OAuth client (one per deployment).
  CREATE TABLE IF NOT EXISTS swiggy_clients (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    registered_at TEXT NOT NULL
  );

  -- Live Swiggy session per Cook In user. Tokens are AES-256-GCM sealed at rest.
  CREATE TABLE IF NOT EXISTS swiggy_sessions (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    expires_at TEXT NOT NULL,
    scope TEXT NOT NULL,
    connected_at TEXT NOT NULL
  );

  -- Short-lived PKCE state between /connect and /callback.
  CREATE TABLE IF NOT EXISTS swiggy_pending (
    state TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    verifier TEXT NOT NULL,
    redirect_uri TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

/** Inserts seed recipes only on a fresh database, so restarts never duplicate content. */
function seed(): void {
  const row = db.prepare('SELECT COUNT(*) AS n FROM recipes').get() as { n: number };
  if (row.n > 0) return;
  const insert = db.prepare(
    `INSERT INTO recipes (id,title,cuisine,diet_tags,meal_type,prep_minutes,cook_minutes,servings,
      hero_image,calories,protein_g,carbs_g,fat_g,fiber_g,sodium_mg,blurb,ingredients,steps,pro_tip)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  );
  for (const r of seedRecipes) {
    insert.run(
      r.id, r.title, r.cuisine, JSON.stringify(r.diet), r.mealType, r.prepMinutes, r.cookMinutes,
      r.servings, r.image, r.calories, r.protein, r.carbs, r.fat, r.fiber, r.sodium, r.blurb,
      JSON.stringify(r.ingredients), JSON.stringify(r.steps), r.proTip ?? null,
    );
  }
  console.log(`seeded ${seedRecipes.length} recipes`);
}

seed();
