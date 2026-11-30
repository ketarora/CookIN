// Live end-to-end check: health -> login -> a real cook/order verdict.
// Prints only what matters for honesty: which engine answered, whether the
// basket was priced from live Swiggy SKUs, and which tools actually succeeded.
const BASE = process.env.API_BASE ?? 'http://127.0.0.1:8787';
const EMAIL = process.env.DEMO_EMAIL ?? 'demo-mx1eis5t@cookin.app';
const PASSWORD = process.env.DEMO_PASSWORD ?? 'cookin-demo-2026';

const json = async (path, init) => {
  const res = await fetch(`${BASE}${path}`, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path} ${res.status}: ${JSON.stringify(body).slice(0, 300)}`);
  return body;
};

const started = Date.now();

const health = await json('/health');
console.log('health:', JSON.stringify(health));

const auth = await json('/auth/login', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
});
console.log('login:', auth.user.displayName, auth.user.id);

const verdict = await json('/agent/decide', {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: `Bearer ${auth.accessToken}` },
  body: JSON.stringify({
    dish: process.env.DISH ?? 'Paneer Bhurji',
    ingredients: (process.env.INGREDIENTS ?? 'paneer, onion, tomato, green chilli, coriander, turmeric')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    minutesAvailable: Number(process.env.MINUTES ?? 30),
    budgetRupees: Number(process.env.BUDGET ?? 250),
  }),
});

console.log('--- verdict ---');
console.log('engine      :', verdict.source, `(confidence ${verdict.confidence})`);
console.log('decision    :', verdict.decision, '|', verdict.headline);
console.log('reasoning   :', verdict.reasoning);
console.log('cost/save   :', `₹${verdict.costRupees} / ₹${verdict.saveRupees}`);
console.log('missing     :', verdict.missing.map((m) => `${m.name} ₹${m.estPrice}`).join(', ') || '(none)');
console.log('livePriced  :', verdict.livePriced, `basket ₹${verdict.basketTotal} vs estimate ₹${verdict.estimatedTotal}`);
console.log('basket      :', verdict.basket.map((b) => `${b.name} ₹${b.price}`).join(', ') || '(empty)');
console.log(
  'tool calls  :',
  verdict.toolCalls.map((c) => `${c.tool}:${c.success ? 'ok' : `FAIL(${c.error ?? c.status})`}`).join(', '),
);
console.log('pricingNote :', verdict.pricingNote ?? '(none)');
console.log('elapsed     :', `${((Date.now() - started) / 1000).toFixed(1)}s`);
