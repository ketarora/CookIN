import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.COOKIN_TEST_URL ?? 'http://127.0.0.1:8787';

async function json(path, init = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init.headers ?? {}) },
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body };
}

test('Cook In API end-to-end smoke test', async () => {
  const health = await json('/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.ok, true);

  const email = `smoke-${Date.now()}@cookin.app`;
  const signup = await json('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password: 'cookin-smoke-password', displayName: 'Smoke Student' }),
  });
  assert.equal(signup.status, 201);
  assert.ok(signup.body.accessToken);
  assert.ok(signup.body.refreshToken);

  const hdr = { authorization: `Bearer ${signup.body.accessToken}` };

  // 4-server Builders Club ecosystem endpoint works even before OAuth
  const eco = await json('/swiggy/ecosystem', { headers: hdr });
  assert.equal(eco.status, 200);
  assert.equal(eco.body.connected, false);
  assert.equal(eco.body.totalAdvertisedTools, 62);
  assert.equal(eco.body.servers.length, 4);

  // Unconnected Swiggy cart strictly returns HTTP 428 (never mock transport)
  const cart = await json('/swiggy/cart', { headers: hdr });
  assert.equal(cart.status, 428);

  // Live Swiggy OAuth DCR + PKCE URL generation
  const oauth = await json('/swiggy/connect', { method: 'POST', headers: hdr, body: '{}' });
  assert.equal(oauth.status, 200);
  assert.ok(oauth.body.url.startsWith('https://mcp.swiggy.com/auth/authorize?'));
  assert.ok(oauth.body.url.includes('code_challenge_method=S256'));

  // Decision endpoint returns valid verdict + non-zero estimated basket total when gaps exist
  const decide = await json('/agent/decide', {
    method: 'POST',
    headers: hdr,
    body: JSON.stringify({
      dish: 'Beetroot tikki',
      ingredients: ['Beetroot', 'Potato', 'Rava', 'Corn starch'],
      pantry: [{ name: 'Potato', quantity: '500 g' }, { name: 'Rava', quantity: '500 g' }],
      cookMinutes: 30,
      minutesAvailable: 35,
      budgetRupees: 200,
    }),
  });
  assert.equal(decide.status, 200);
  assert.ok(['cook', 'order'].includes(decide.body.decision));
  if (decide.body.missing.length > 0) {
    assert.ok(decide.body.basketTotal > 0, 'basketTotal must never be 0 when missing items exist');
  }

  // Activity log + receipt round trip
  const today = new Date().toISOString().slice(0, 10);
  const logged = await json('/logs', {
    method: 'POST',
    headers: hdr,
    body: JSON.stringify({ date: today, mealsLogged: 4, caloriesConsumed: 1700 }),
  });
  assert.equal(logged.status, 201);
  assert.equal(logged.body.healthy, true);

  const logsList = await json('/logs?limit=30', { headers: hdr });
  assert.equal(logsList.status, 200);
  assert.ok(logsList.body.logs.some((l) => l.date === today && l.mealsLogged === 4));

  const receipt = await json('/agent/receipt', { headers: hdr });
  assert.equal(receipt.status, 200);
  assert.ok(receipt.body.mealsCooked > 0);
  assert.ok(receipt.body.rupeesSaved > 0);

  // Privacy deletion cascade removes the test user cleanly
  const del = await json('/auth/me', { method: 'DELETE', headers: hdr });
  assert.equal(del.status, 200);
  assert.equal(del.body.deleted, true);

  const afterDel = await json('/auth/me', { headers: hdr });
  assert.equal(afterDel.status, 401);
});

