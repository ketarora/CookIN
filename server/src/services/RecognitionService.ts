import { z } from 'zod';
import { aiConfigured, generateJsonFromImage } from './ai';
import { ApiError } from '../lib/http';

/** One detected ingredient, with the confidence the UI must surface before trusting it. */
export type DetectedIngredient = {
  name: string;
  quantity: string;
  unit: string;
  category: string;
  confidence: number;
};

const responseSchema = z.object({
  items: z
    .array(
      z.object({
        name: z.string().min(1),
        quantity: z.string().default('1'),
        unit: z.string().default(''),
        category: z.string().default('Other'),
        confidence: z.coerce.number().min(0).max(1).default(0.7),
      }),
    )
    .max(30),
});

const CATEGORIES = 'Fruits & Vegetables, Dairy & Eggs, Meat & Seafood, Grains & Staples, Spices & Oils, Packaged & Other';

const PROMPT = `You are a kitchen inventory scanner for an Indian cooking app.
Look at this photo of a fridge, shelf, or pantry and list the edible ingredients you can actually identify.

Rules:
- Only list food items. Ignore containers, labels, hands, and appliances.
- Use common Indian grocery names (paneer, rava, atta, curd, besan, toor dal).
- "quantity" must be a short human estimate like "1", "500 g", "1/2", "3".
- "category" must be exactly one of: ${CATEGORIES}.
- "confidence" is 0-1 and must be honest: below 0.55 when the item is partially hidden or ambiguous.
- Return JSON: {"items":[{"name":"","quantity":"","unit":"","category":"","confidence":0}]}`;

/** Sends a base64 photo to the vision model and returns normalised, confidence-tagged ingredients. */
export async function recognizeIngredients(
  base64: string,
  mimeType: string,
): Promise<DetectedIngredient[]> {
  if (!aiConfigured) {
    throw new ApiError(503, 'Fridge scanning needs GEMINI_API_KEY or OPENROUTER_API_KEY to be set');
  }
  const parsed = responseSchema.safeParse(await generateJsonFromImage(PROMPT, base64, mimeType));
  if (!parsed.success) throw new ApiError(502, 'Could not read that photo — try a clearer angle');

  return parsed.data.items.map((item) => ({
    name: item.name.trim(),
    quantity: item.quantity.trim() || '1',
    unit: item.unit.trim(),
    category: item.category.trim(),
    confidence: Math.round(item.confidence * 100) / 100,
  }));
}
