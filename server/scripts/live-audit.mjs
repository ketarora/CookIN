// Full live audit against the running API. Each section is isolated so one
// Swiggy hiccup does not hide the state of the rest.
const BASE = process.env.API_BASE ?? 'http://127.0.0.1:8787';
const EMAIL = process.env.DEMO_EMAIL ?? 'demo-mx1eis5t@cookin.app';
const PASSWORD = process.env.DEMO_PASSWORD ?? 'cookin-demo-2026';

let token = '';
const call = async (path, init = {}) => {
  const headers = { ...(init.headers ?? {}) };
  if (token) headers.authorization = `Bearer ${token}`;
  if (init.body) headers['content-type'] = 'application/json';
  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
};

const section = async (name, fn) => {
  try {
    const value = await fn();
    console.log(`\n[${name}]\n${typeof value === 'string' ? value : JSON.stringify(value, null, 1)}`);
  } catch (err) {
    console.log(`\n[${name}]\n  FAILED: ${err.message}`);
  }
};

await section('health', async () => (await call('/health')).body);

await section('login', async () => {
  const { body } = await call('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  token = body.accessToken ?? '';
  return { user: body.user?.displayName, token: token ? 'issued' : 'MISSING' };
});

await section('swiggy session', async () => (await call('/swiggy/session')).body);

await section('ecosystem tool counts', async () => {
  const { status, body } = await call('/swiggy/ecosystem');
  const servers = body.servers ?? body;
  if (Array.isArray(servers)) {
    return [
      `http ${status}`,
      ...servers.map(
        (s) => `${s.domain ?? s.name}: ${(s.discoveredTools ?? s.tools ?? []).length} tools, ${s.status ?? 'unknown'}` +
          (s.error ? ` (${s.error.slice(0, 90)})` : ''),
      ),
    ];
  }
  return Object.entries(servers).map(([k, v]) => `${k}: ${Array.isArray(v?.tools) ? v.tools.length + ' tools' : JSON.stringify(v).slice(0, 80)}`);
});

await section('instamart tool schemas (address/cart)', async () => {
  const { status, body } = await call('/swiggy/tools?domain=instamart');
  const wanted = ['create_address', 'update_cart', 'get_cart', 'checkout'];
  const tools = (body.tools ?? []).filter((t) => wanted.includes(t.name));
  return {
    http: status,
    total: (body.tools ?? []).length,
    error: body.error,
    tools: tools.map((t) => ({ name: t.name, required: t.inputSchema?.required, properties: Object.keys(t.inputSchema?.properties ?? {}) })),
  };
});

await section('saved addresses', async () => {
  const { body } = await call('/swiggy/addresses');
  const list = body.addresses?.addresses ?? body.addresses ?? [];
  const rows = Array.isArray(list) ? list : [];
  return {
    count: rows.length,
    sample: rows.slice(0, 3).map((a) => ({
      id: String(a.id ?? a.addressId ?? '').slice(0, 8),
      city: a.city ?? a.addressLine ?? undefined,
      serviceable: a.serviceable ?? a.isServiceable ?? undefined,
    })),
  };
});

await section('gap verdict (Gemini + live prices)', async () => {
  const started = Date.now();
  const { body } = await call('/agent/decide', {
    method: 'POST',
    body: JSON.stringify({
      dish: 'Thai Green Curry',
      ingredients: ['basil', 'coconut milk', 'lemongrass', 'thai green curry paste', 'chicken', 'rice'],
      minutesAvailable: 40,
      budgetRupees: 400,
    }),
  });
  return {
    engine: body.source,
    confidence: body.confidence,
    decision: body.decision,
    headline: body.headline,
    missing: (body.missing ?? []).map((m) => `${m.name} ₹${m.estPrice}`),
    livePriced: body.livePriced,
    basketTotal: body.basketTotal,
    estimatedTotal: body.estimatedTotal,
    basket: (body.basket ?? []).map((b) => `${b.name} ₹${b.price}`),
    tools: (body.toolCalls ?? []).map((c) => `${c.tool}:${c.ok ? 'ok' : c.error}`),
    seconds: ((Date.now() - started) / 1000).toFixed(1),
  };
});

await section('live cart', async () => {
  const { body } = await call('/swiggy/cart');
  return {
    blocked: body.blocked ?? null,
    total: body.total ?? body.billTotal ?? null,
    items: (body.items ?? []).map((i) => `${i.name ?? i.displayName} x${i.quantity ?? i.qty}`),
    tool: body.toolCall && { tool: body.toolCall.tool, ok: body.toolCall.ok, error: body.toolCall.error },
  };
});

await section('dineout', async () => {
  const { status, body } = await call('/swiggy/dineout', { method: 'POST', body: JSON.stringify({ query: 'Kota' }) });
  const restaurants = body.restaurants ?? body.results ?? [];
  return {
    http: status,
    error: body.error,
    ok: body.toolCall?.ok,
    toolError: body.toolCall?.error,
    count: Array.isArray(restaurants) ? restaurants.length : undefined,
    first: Array.isArray(restaurants) ? restaurants[0]?.name ?? restaurants[0]?.restaurantName : undefined,
  };
});

await section('receipt', async () => (await call('/agent/receipt')).body);

await section('mcp trace (last 10)', async () => {
  const { body } = await call('/swiggy/trace');
  return (body.trace ?? []).slice(-10).map((t) => `${t.domain}/${t.tool} ${t.ok ? 'ok' : 'FAIL'} ${t.latencyMs}ms ${t.summary?.slice(0, 70)}`);
});
