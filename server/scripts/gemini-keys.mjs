// Probes every (key, model) pair with a 1-token request and reports the exact
// status + quota reason. Never prints key material.
import { readFileSync } from 'node:fs';

const env = readFileSync(new URL('../.env', import.meta.url), 'utf8');
const read = (name) => env.match(new RegExp(`^${name}=(.*)$`, 'm'))?.[1]?.trim() ?? '';
const keys = [read('GEMINI_API_KEY'), read('GEMINI_API_KEY_2')].filter(Boolean);
const models = (process.env.MODELS ?? 'gemini-3-flash-preview,gemini-flash-lite-latest,gemini-2.5-flash,gemini-2.5-flash-lite')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);

console.log(`keys: ${keys.length}, models: ${models.join(', ')}\n`);

for (const [i, key] of keys.entries()) {
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Reply with the single word ok' }] }],
          generationConfig: { maxOutputTokens: 2048, temperature: 0 },
        }),
        signal: AbortSignal.timeout(30_000),
      });
      const body = await res.json().catch(() => ({}));
      const text = body?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? '';
      const detail =
        body?.error?.message?.split('\n')[0]?.slice(0, 150) ??
        (text ? `answered: ${text.trim().slice(0, 40)}` : `no text (${JSON.stringify(body).slice(0, 120)})`);
      console.log(`key${i + 1} ${res.status} ${model.padEnd(30)} ${detail}`);
    } catch (err) {
      console.log(`key${i + 1} ERR ${model.padEnd(30)} ${err.message}`);
    }
  }
}
