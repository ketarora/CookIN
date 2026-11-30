import 'dotenv/config';
import { z } from 'zod';

/**
 * Validated process configuration. Fails fast and loudly rather than letting a
 * missing secret turn into a confusing runtime 401 or a silent no-op AI call.
 */
const schema = z.object({
  PORT: z.coerce
    .number()
    .int()
    .default(8787)
    // Some shells export PORT=0; treat that as "unset" so we never bind a random port.
    .transform((port) => (port === 0 ? 8787 : port)),
  APP_ORIGIN: z.string().default('http://127.0.0.1:4321'),
  JWT_SECRET: z.string().min(16).default('dev-only-secret-change-me-32chars'),
  DATABASE_PATH: z.string().default('./data/cookin.db'),
  // Demo builds backfill a starter history for empty accounts so Track and
  // Monthly are reviewable. Set to 'false' for any real deployment.
  SEED_DEMO_HISTORY: z
    .string()
    .default('true')
    .transform((value) => value !== 'false'),
  GEMINI_API_KEY: z.string().optional(),
  // Second free-tier key. A single Gemini key runs out of daily quota mid-demo;
  // ai.ts rotates to this one and cools the exhausted key down.
  GEMINI_API_KEY_2: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-3-flash-preview'),
  GEMINI_VISION_MODEL: z.string().default('gemini-3-flash-preview'),
  // Google retires model names without notice and daily quotas are per model, so
  // the ladder lists every model that answered on the current keys.
  GEMINI_FALLBACK_MODELS: z.string().default('gemini-flash-lite-latest,gemini-3.5-flash-lite'),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_MODEL: z.string().default('openrouter/free'),
  OPENROUTER_VISION_MODEL: z.string().default('nvidia/nemotron-3.5-super-vl:free'),
  SWIGGY_MCP_INSTAMART_URL: z.string().default('https://mcp.swiggy.com/im'),
  SWIGGY_MCP_FOOD_URL: z.string().default('https://mcp.swiggy.com/food'),
  SWIGGY_MCP_DINEOUT_URL: z.string().default('https://mcp.swiggy.com/dineout'),
  SWIGGY_MCP_SCENES_URL: z.string().default('https://mcp.swiggy.com/scenes'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = parsed.data;

/**
 * Every configured Gemini key, in rotation order. Either variable may hold a
 * comma-separated list, so extra keys can be added without a code change.
 */
export const geminiApiKeys: string[] = [config.GEMINI_API_KEY, config.GEMINI_API_KEY_2]
  .flatMap((value) => (value ?? '').split(','))
  .map((value) => value.trim())
  .filter((value) => value.length > 0);

/** Which AI provider is available, in preference order. Null means the agent runs deterministically. */
export const aiProvider: 'gemini' | 'openrouter' | null =
  geminiApiKeys.length > 0 ? 'gemini' : config.OPENROUTER_API_KEY ? 'openrouter' : null;
