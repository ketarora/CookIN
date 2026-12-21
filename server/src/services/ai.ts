import { config, aiProvider, geminiApiKeys } from '../config';
import { ApiError } from '../lib/http';

type TextPart = { text: string };
type ImagePart = { inlineData: { mimeType: string; data: string } };
type Part = TextPart | ImagePart;

const TIMEOUT_MS = 30_000;

/** How long a key that reported quota exhaustion is skipped before we try it again. */
const QUOTA_COOLDOWN_MS = 5 * 60_000;
/** A rejected key (401/403) is not coming back this session; park it far longer. */
const REJECTED_COOLDOWN_MS = 60 * 60_000;

/** True when either provider is configured; callers fall back to deterministic logic otherwise. */
export const aiConfigured = aiProvider !== null;

/** Ordered model list: primary first, then configured fallbacks. */
const MODELS = [config.GEMINI_MODEL, ...config.GEMINI_FALLBACK_MODELS.split(',')]
  .map((m) => m.trim())
  .filter(Boolean);

/** Per-key "do not use before" timestamps. Survives for the life of the process. */
const keyCooldownUntil = new Map<string, number>();
/** Round-robin cursor so a healthy key keeps serving instead of restarting at key #1 every call. */
let keyCursor = 0;
/** The last model that actually answered — surfaced on /health so the UI's AI claim is checkable. */
let lastAnsweredModel = '';

/** Name of the model behind the most recent successful call, e.g. "gemini-flash-lite-latest". */
export function lastModelUsed(): string {
  return lastAnsweredModel;
}

/** A Gemini HTTP failure that keeps the status so callers can distinguish quota from real errors. */
class GeminiHttpError extends ApiError {
  constructor(
    status: number,
    readonly model: string,
    message: string,
  ) {
    super(status, message);
    this.name = 'GeminiHttpError';
  }
}

/**
 * Keys in the order we should try them: healthy keys from the cursor onward first,
 * cooling keys last (only reached when every key is out of quota).
 */
function orderedKeys(): string[] {
  if (geminiApiKeys.length === 0) return [];
  const start = keyCursor % geminiApiKeys.length;
  const rotated = [...geminiApiKeys.slice(start), ...geminiApiKeys.slice(0, start)];
  const now = Date.now();
  const ready = rotated.filter((key) => (keyCooldownUntil.get(key) ?? 0) <= now);
  return ready.length > 0 ? ready : rotated;
}

/**
 * Tries every (model, key) pair until one answers. A quota error moves to the next
 * key — that is the whole point of holding two keys: one free-tier daily quota is
 * not enough for a demo day. A model-level failure moves to the next model.
 */
async function callGemini(parts: Part[], opts: { json: boolean; temperature: number }): Promise<string> {
  if (geminiApiKeys.length === 0) throw new ApiError(503, 'No Gemini API key is configured');

  let lastError: unknown = new ApiError(502, 'No Gemini model responded');
  const keys = orderedKeys();

  for (const model of MODELS) {
    for (const key of keys) {
      try {
        const text = await callGeminiModel(model, key, parts, opts);
        // Remember the winner so the next call starts on a key that works.
        const index = geminiApiKeys.indexOf(key);
        if (index >= 0) keyCursor = index;
        lastAnsweredModel = model;
        return text;
      } catch (err) {
        lastError = err;
        if (err instanceof GeminiHttpError && (err.status === 429 || err.status === 403 || err.status === 401)) {
          keyCooldownUntil.set(key, Date.now() + (err.status === 429 ? QUOTA_COOLDOWN_MS : REJECTED_COOLDOWN_MS));
          const next = geminiApiKeys.indexOf(key) + 1;
          keyCursor = next % geminiApiKeys.length;
          console.warn('[ai:gemini] key quota/rejected, rotating key:', err.status);
          continue;
        }
        // Non-key failure (bad model name, safety block, timeout): next model.
        console.warn('[ai:gemini] model failed, trying next:', model);
        break;
      }
    }
  }
  throw lastError;
}

/** Calls one specific Gemini model with one specific key and returns the raw text. */
async function callGeminiModel(
  model: string,
  apiKey: string,
  parts: Part[],
  opts: { json: boolean; temperature: number },
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: opts.temperature,
        // Gemini 3 spends part of this budget on thinking; 2048 truncated real JSON.
        maxOutputTokens: 8192,
        ...(opts.json ? { responseMimeType: 'application/json' } : {}),
      },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const body = await res.text();
    console.error('[ai:gemini]', model, res.status, body.slice(0, 300));
    throw new GeminiHttpError(res.status, model, 'The AI provider rejected the request');
  }
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  if (!text.trim()) throw new ApiError(502, 'The AI provider returned an empty response');
  return text;
}

/** Calls OpenRouter's chat completions endpoint, used directly or as cross-provider fallback when Gemini fails. */
async function callOpenRouter(parts: Part[], opts: { json: boolean }): Promise<string> {
  const hasImage = parts.some((p) => 'inlineData' in p);
  const model = hasImage ? config.OPENROUTER_VISION_MODEL : config.OPENROUTER_MODEL;
  const content = parts.map((p) =>
    'text' in p
      ? { type: 'text' as const, text: p.text }
      : { type: 'image_url' as const, image_url: { url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}` } },
  );

  const send = (useJsonFormat: boolean) =>
    fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${config.OPENROUTER_API_KEY ?? ''}`,
        'x-title': 'Cook In',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content }],
        temperature: 0.4,
        ...(useJsonFormat ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

  let res = await send(opts.json);
  // Several OpenRouter vision/free models reject response_format with 400; parseJson already parses prose cleanly.
  if (res.status === 400 && opts.json) {
    res = await send(false);
  }
  if (!res.ok) {
    const body = await res.text();
    console.error('[ai:openrouter]', model, res.status, body.slice(0, 300));
    throw new ApiError(502, 'The AI provider rejected the request');
  }
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = json.choices?.[0]?.message?.content ?? '';
  if (!text.trim()) throw new ApiError(502, 'The AI provider returned an empty response');
  lastAnsweredModel = `${model} (openrouter)`;
  return text;
}

/** Runs Gemini first when configured, automatically failing over to OpenRouter if available. */
async function callWithFailover(parts: Part[], opts: { json: boolean; temperature: number }): Promise<string> {
  if (!aiProvider) throw new ApiError(503, 'No AI provider is configured');

  if (geminiApiKeys.length > 0) {
    try {
      return await callGemini(parts, opts);
    } catch (err) {
      if (!config.OPENROUTER_API_KEY) throw err;
      console.warn('[ai] Gemini unavailable, failing over to OpenRouter');
    }
  }
  return callOpenRouter(parts, opts);
}

/** Runs a prompt through the configured provider and returns plain text. */
export async function generateText(prompt: string, temperature = 0.5): Promise<string> {
  return callWithFailover([{ text: prompt }], { json: false, temperature });
}

/** Runs a prompt that must return JSON, tolerant of markdown fences from the provider. */
export async function generateJson<T>(prompt: string, temperature = 0.35): Promise<T> {
  const raw = await callWithFailover([{ text: prompt }], { json: true, temperature });
  return parseJson<T>(raw);
}

/** Sends an image plus prompt and expects JSON back — the fridge-scan path. */
export async function generateJsonFromImage<T>(
  prompt: string,
  base64: string,
  mimeType: string,
  temperature = 0.2,
): Promise<T> {
  const parts: Part[] = [{ inlineData: { mimeType, data: base64 } }, { text: prompt }];
  const raw = await callWithFailover(parts, { json: true, temperature });
  return parseJson<T>(raw);
}

/** Which keys are currently cooling down — surfaced on /health so outages are diagnosable. */
export function geminiKeyStatus(): { configured: number; cooling: number; nextRetryInSeconds: number } {
  const now = Date.now();
  const waits = geminiApiKeys
    .map((key) => keyCooldownUntil.get(key) ?? 0)
    .filter((until) => until > now)
    .map((until) => Math.ceil((until - now) / 1000));
  return {
    configured: geminiApiKeys.length,
    cooling: waits.length,
    nextRetryInSeconds: waits.length > 0 ? Math.min(...waits) : 0,
  };
}

/** Strips prose or fences around a JSON object and parses it. */
function parseJson<T>(raw: string): T {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  const slice = start >= 0 && end > start ? raw.slice(start, end + 1) : raw;
  try {
    return JSON.parse(slice) as T;
  } catch {
    console.error('[ai:parse]', raw.slice(0, 400));
    throw new ApiError(502, 'The AI provider returned malformed JSON');
  }
}
