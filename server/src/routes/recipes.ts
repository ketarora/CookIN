import { Router } from 'express';
import { db } from '../db';
import { asyncHandler } from '../lib/http';
import { requireAuth, type AuthedRequest } from '../lib/auth';

const router = Router();
router.use(requireAuth);

type RecipeRow = {
  id: string; title: string; cuisine: string; diet_tags: string; meal_type: string;
  prep_minutes: number; cook_minutes: number; servings: number; hero_image: string;
  calories: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number;
  sodium_mg: number; blurb: string; ingredients: string; steps: string; pro_tip: string | null;
};

/** Maps a stored recipe row to the API shape shared with the client. */
function toRecipe(row: RecipeRow) {
  return {
    id: row.id,
    title: row.title,
    cuisine: row.cuisine,
    diet: JSON.parse(row.diet_tags) as string[],
    mealType: row.meal_type,
    prepMinutes: row.prep_minutes,
    cookMinutes: row.cook_minutes,
    servings: row.servings,
    image: row.hero_image,
    calories: row.calories,
    nutrients: [
      { label: 'Calories', value: `${row.calories} kcal` },
      { label: 'Protein', value: `${row.protein_g} g` },
      { label: 'Carbs', value: `${row.carbs_g} g` },
      { label: 'Fat', value: `${row.fat_g} g` },
      { label: 'Fiber', value: `${row.fiber_g} g` },
      { label: 'Sodium', value: `${row.sodium_mg} mg` },
    ],
    blurb: row.blurb,
    ingredients: JSON.parse(row.ingredients) as { name: string; quantity: string }[],
    steps: JSON.parse(row.steps) as string[],
    proTip: row.pro_tip ?? undefined,
  };
}

/**
 * Lists recipes, optionally ranked by how much of each one the caller already owns.
 * Returns `coverage` so the UI can honestly say "you have 4 of 6 ingredients".
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const matchStock = req.query.matchStock === 'true';
    const rows = db.prepare('SELECT * FROM recipes ORDER BY title').all() as RecipeRow[];

    const owned = new Set(
      (db.prepare('SELECT lower(name) AS name FROM stock_items WHERE user_id = ? AND status = ?').all(userId, 'available') as { name: string }[])
        .map((r) => r.name),
    );

    const recipes = rows.map((row) => {
      const recipe = toRecipe(row);
      const have = recipe.ingredients.filter((i) => owned.has(i.name.toLowerCase())).length;
      return {
        ...recipe,
        coverage: recipe.ingredients.length ? have / recipe.ingredients.length : 0,
        haveCount: have,
        totalCount: recipe.ingredients.length,
        missing: recipe.ingredients.filter((i) => !owned.has(i.name.toLowerCase())).map((i) => i.name),
      };
    });

    if (matchStock) recipes.sort((a, b) => b.coverage - a.coverage);
    res.json({ recipes });
  }),
);

/** Returns one recipe by id. */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const row = db.prepare('SELECT * FROM recipes WHERE id = ?').get(String(req.params.id)) as RecipeRow | undefined;
    if (!row) {
      res.status(404).json({ error: 'Recipe not found' });
      return;
    }
    res.json({ recipe: toRecipe(row) });
  }),
);

export default router;
