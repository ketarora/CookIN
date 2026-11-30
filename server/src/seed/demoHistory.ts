import { randomUUID } from 'node:crypto';
import { db } from '../db';

/**
 * Gives a brand-new demo account a three-week cooking history so the receipt and
 * track screens show a real loop instead of zeros.
 *
 * DEMO ONLY. Production signups must start empty — this exists because the
 * review artefact needs a populated state to demonstrate, and an empty receipt
 * reads as a broken feature. Remove this call before any hosted deployment.
 */
export function seedDemoHistory(userId: string): void {
  const insert = db.prepare(
    `INSERT INTO activity_logs (id,user_id,log_date,meals_logged,calories_consumed,healthy)
     VALUES (?,?,?,?,?,?)
     ON CONFLICT(user_id, log_date) DO NOTHING`,
  );

  // Includes today so the streak counter has an unbroken run to render.
  for (let daysAgo = 20; daysAgo >= 0; daysAgo -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const key = date.toISOString().slice(0, 10);
    const weekday = date.getDay();

    // A believable pattern: strong weekends, a couple of honest misses midweek.
    let meals: number;
    if (weekday === 0 || weekday === 6) meals = 3;
    else if (daysAgo % 7 === 3) meals = 1;
    else if (daysAgo % 5 === 0) meals = 2;
    else meals = 2 + (daysAgo % 2);

    const calories = meals * (320 + ((daysAgo * 17) % 90));

    insert.run(randomUUID(), userId, key, meals, calories, meals >= 2 ? 1 : 0);
  }
}
