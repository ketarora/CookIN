import { randomUUID } from 'node:crypto';
import { db } from '../db';

/** Formats a date offset from today as a local YYYY-MM-DD key. */
function dateOffset(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const STARTER_SHOPPING = [
  { name: 'Paneer', quantity: '200 g' },
  { name: 'Spinach', quantity: '1 bunch' },
];

const STARTER_PLAN: {
  day: 'today' | 'tomorrow';
  slot: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  recipeId: string;
  status: 'pending' | 'in_progress' | 'completed';
}[] = [
  { day: 'today', slot: 'breakfast', recipeId: 'blueberry-smoothie', status: 'completed' },
  { day: 'today', slot: 'lunch', recipeId: 'mushroom-pan-spice', status: 'completed' },
  { day: 'today', slot: 'dinner', recipeId: 'tacos-pineapple-salsa', status: 'pending' },
  { day: 'today', slot: 'snack', recipeId: 'beetroot-tikki', status: 'in_progress' },
  { day: 'tomorrow', slot: 'breakfast', recipeId: 'overnight-oats', status: 'pending' },
  { day: 'tomorrow', slot: 'lunch', recipeId: 'quinoa-upma', status: 'pending' },
  { day: 'tomorrow', slot: 'dinner', recipeId: 'palak-shorba', status: 'pending' },
];

/**
 * Seeds the starter shop list and meal plan for a new demo account.
 * Runs once at signup so every device reads the same rows from SQLite.
 */
export function seedStarterPlanAndShopping(userId: string): void {
  const now = new Date().toISOString();

  const insertShop = db.prepare(
    'INSERT INTO shopping_list_items (id,user_id,name,quantity,added_from,purchased,created_at) VALUES (?,?,?,?,?,?,?)',
  );
  for (const item of STARTER_SHOPPING) {
    insertShop.run(randomUUID(), userId, item.name, item.quantity, 'starter', 0, now);
  }

  const insertPlan = db.prepare(
    'INSERT INTO meal_plan_entries (id,user_id,recipe_id,scheduled_date,meal_slot,status,created_at) VALUES (?,?,?,?,?,?,?)',
  );
  for (const entry of STARTER_PLAN) {
    insertPlan.run(
      randomUUID(),
      userId,
      entry.recipeId,
      dateOffset(entry.day === 'today' ? 0 : 1),
      entry.slot,
      entry.status,
      now,
    );
  }
}
