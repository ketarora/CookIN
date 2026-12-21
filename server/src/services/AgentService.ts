import { z } from 'zod';
import { aiConfigured, generateJson } from './ai';

/** A pantry line the agent may reason about. */
export type PantryLine = { name: string; quantity?: string };

/** The agent's verdict for one dish tonight. */
export type AgentDecision = {
  decision: 'cook' | 'order';
  headline: string;
  reasoning: string;
  confidence: number;
  timeMinutes: number;
  costRupees: number;
  saveRupees: number;
  healthScore: number;
  missing: { name: string; quantity: string; estPrice: number }[];
  steps: string[];
  source: 'ai' | 'heuristic';
};

const schema = z.object({
  decision: z.enum(['cook', 'order']),
  headline: z.string().min(1),
  reasoning: z.string().min(1),
  confidence: z.coerce.number().min(0).max(1),
  timeMinutes: z.coerce.number().int().min(1).max(240),
  missing: z
    .array(z.object({ name: z.string(), quantity: z.string().default('1'), estPrice: z.coerce.number().min(0) }))
    .default([]),
  steps: z.array(z.string()).max(8).default([]),
});

const PROMPT_HEADER = `You are Cook In's meal agent for an Indian college student.
You decide, honestly, whether they should COOK tonight's dish or ORDER it.

You are not a salesperson. If ordering is genuinely better tonight, say order.
Weigh: minutes available, what is already in the pantry, the student's budget, and how much food would be wasted if they cook.

Money rules (India, 2026):
- A home-cooked serving of a simple Indian dish costs roughly 40-80 rupees in ingredients.
- Ordering one comparable dish on Swiggy costs 180-320 rupees including fees.
- Only list ingredients as "missing" if they are truly absent from the pantry; substitutions the student can make do not count.
- Assume salt, water, cooking oil and basic masalas are already in a student kitchen. Never list them as missing.
- Return at most 5 missing items, most important first. Ingredient lines may include quantities, "OR" alternatives and packaging notes — reduce them to the plain grocery name ("3 medium or 2 large potatoes (275 grams)" -> "Potato").
- Estimate each missing ingredient's price at a realistic Indian grocery price.

Health rules: favour dishes with vegetables and protein; be honest if the dish is fried.

Return strict JSON:
{"decision":"cook|order","headline":"2 to 5 plain words, natural tone (e.g. Make it at home, Order tonight)","reasoning":"1 concise sentence under 16 words about pantry coverage, time and cost",
 "confidence":0.0,"timeMinutes":0,"missing":[{"name":"","quantity":"","estPrice":0}],
 "steps":["3 to 6 short imperative steps"]}`;

/** Reduces a recipe ingredient line to a plain grocery name. */
function groceryName(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^or\s+/i, '')
    .replace(/^[\d\s½¼¾/.-]+/, '')
    .split(/\s+or\s+/i)
    .pop()!
    .replace(/^[\d\s½¼¾/.-]+/, '')
    .replace(/^(cups?|tablespoons?|teaspoons?|tbsp|tsp|g|kg|ml|cloves?|slices?|inch|large|medium|small|medium-?sized)\b\.?\s*/i, '')
    .replace(/^-\s*/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
}

/** Recipe lines that are choices or serving notes, not groceries to buy. */
const NOT_A_PURCHASE = /(your choice|to taste|optional|for garnish|for serving|as needed|for frying|for drizzling)/i;

/** Deterministic fallback used when no AI provider is configured, so the demo never dead-ends. */
function heuristic(input: { pantry: PantryLine[]; ingredients: string[]; cookMinutes: number; minutesAvailable: number }): AgentDecision {
  const have = new Set(input.pantry.map((p) => p.name.toLowerCase()));
  const named = input.ingredients.map(groceryName).filter((name) => Boolean(name) && !NOT_A_PURCHASE.test(name));
  const basics = new Set(['salt', 'oil', 'water', 'cooking oil']);
  const missing = [...new Set(named)].filter(
    (i) => !basics.has(i.toLowerCase()) && ![...have].some((h) => h.includes(i.toLowerCase()) || i.toLowerCase().includes(h)),
  );
  const canCook = input.cookMinutes <= input.minutesAvailable && missing.length <= 2;
  return {
    decision: canCook ? 'cook' : 'order',
    headline: canCook ? 'Make it at home' : 'Order tonight',
    reasoning: canCook
      ? `You own ${input.ingredients.length - missing.length} of ${input.ingredients.length} items and have ${input.minutesAvailable} minutes.`
      : `${missing.length} items missing for a ${input.minutesAvailable} min window — ordering fits better.`,
    confidence: 0.62,
    timeMinutes: canCook ? input.cookMinutes : 28,
    costRupees: canCook ? 60 + missing.length * 35 : 240,
    saveRupees: canCook ? 180 : 0,
    healthScore: canCook ? 78 : 55,
    missing: missing.map((name) => ({ name, quantity: '1', estPrice: 35 })),
    steps: canCook
      ? ['Prep the vegetables', 'Heat the pan', 'Cook through and plate']
      : ['Open the Swiggy cart', 'Pick a high-protein bowl', 'Check the delivery ETA'],
    source: 'heuristic',
  };
}

/**
 * Decides cook vs order for one dish, naming exactly what must be bought if cooking.
 * Falls back to a deterministic heuristic when AI is unavailable or malformed.
 */
export async function decideMeal(input: {
  dish: string;
  ingredients: string[];
  pantry: PantryLine[];
  cookMinutes: number;
  minutesAvailable: number;
  budgetRupees: number;
}): Promise<AgentDecision> {
  if (!aiConfigured) return heuristic(input);

  const prompt = `${PROMPT_HEADER}

DISH: ${input.dish}
SOURCE: Cook In student recipe library
FULL INGREDIENT LIST: ${input.ingredients.join(', ') || '(unknown)'}
PANTRY (already owned): ${input.pantry.map((p) => `${p.name}${p.quantity ? ` (${p.quantity})` : ''}`).join(', ') || '(empty)'}
ACTIVE COOK TIME: ${input.cookMinutes} minutes
MINUTES AVAILABLE TONIGHT: ${input.minutesAvailable}
BUDGET FOR TONIGHT: ${input.budgetRupees} rupees`;

  try {
    const parsed = schema.safeParse(await generateJson(prompt));
    if (!parsed.success) return heuristic(input);
    const d = parsed.data;
    const cost = d.decision === 'cook'
      ? 60 + d.missing.reduce((sum, m) => sum + m.estPrice, 0)
      : 240;
    return {
      decision: d.decision,
      headline: d.headline,
      reasoning: d.reasoning,
      confidence: Math.round(d.confidence * 100) / 100,
      timeMinutes: d.timeMinutes,
      costRupees: Math.round(cost),
      saveRupees: d.decision === 'cook' ? Math.max(0, 240 - Math.round(cost)) : 0,
      healthScore: d.decision === 'cook' ? 82 : 54,
      missing: d.missing,
      steps: d.steps,
      source: 'ai',
    };
  } catch {
    return heuristic(input);
  }
}
