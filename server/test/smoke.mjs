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
  assert.equal(typeof health.body.openrouterConfigured, 'boolean');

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

  // Disconnecting when idle is idempotent and OAuth callback rejects empty queries cleanly
  const disconnect = await json('/swiggy/session', { method: 'DELETE', headers: hdr });
  assert.equal(disconnect.status, 200);
  assert.equal(disconnect.body.connected, false);
  const badCallback = await fetch(`${BASE}/swiggy/callback`);
  assert.equal(badCallback.status, 400);

  // Live Swiggy OAuth DCR + PKCE URL generation
  const oauth = await json('/swiggy/connect', { method: 'POST', headers: hdr, body: '{}' });
  assert.equal(oauth.status, 200);
  assert.ok(oauth.body.url.startsWith('https://mcp.swiggy.com/auth/authorize?'));
  assert.ok(oauth.body.url.includes('code_challenge_method=S256'));
  assert.equal(typeof oauth.body.redirectUri, 'string');
  assert.equal(typeof oauth.body.whitelisted, 'boolean');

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

  // Shopping list CRUD round-trip
  const shopAdd = await json('/shopping/items', {
    method: 'POST',
    headers: hdr,
    body: JSON.stringify({
      items: [
        { name: 'Chilli flakes', quantity: '1 jar', addedFrom: 'smoke' },
        { name: 'Chilli flakes', quantity: '1 jar', addedFrom: 'smoke' },
      ],
    }),
  });
  assert.equal(shopAdd.status, 201);
  assert.equal(shopAdd.body.items.length, 1);
  const shopId = shopAdd.body.items[0].id;

  const shopList = await json('/shopping', { headers: hdr });
  assert.equal(shopList.status, 200);
  assert.ok(shopList.body.items.some((i) => i.id === shopId && i.purchased === false));

  const shopPatch = await json(`/shopping/items/${shopId}`, {
    method: 'PATCH',
    headers: hdr,
    body: JSON.stringify({ purchased: true }),
  });
  assert.equal(shopPatch.status, 200);

  const shopClear = await json('/shopping/purchased', { method: 'DELETE', headers: hdr });
  assert.equal(shopClear.status, 200);
  const shopAfterClear = await json('/shopping', { headers: hdr });
  assert.equal(shopAfterClear.body.items.length, 0);

  // Meal plan scheduling & status update (works with catalog IDs outside recipes seed too)
  const planAdd = await json('/plan/entries', {
    method: 'POST',
    headers: hdr,
    body: JSON.stringify({ recipeId: 'beetroot-tikki', scheduledDate: today, mealSlot: 'dinner' }),
  });
  assert.equal(planAdd.status, 201);
  const planId = planAdd.body.entry.id;

  const planPatch = await json('/plan/entries', {
    method: 'PATCH',
    headers: hdr,
    body: JSON.stringify({ id: planId, status: 'completed' }),
  });
  assert.equal(planPatch.status, 200);

  const planList = await json('/plan', { headers: hdr });
  assert.equal(planList.status, 200);
  assert.ok(planList.body.entries.some((e) => e.id === planId && e.status === 'completed'));

  // Rescheduling the same day and slot replaces the earlier entry instead of duplicating it.
  const planReschedule = await json('/plan/entries', {
    method: 'POST',
    headers: hdr,
    body: JSON.stringify({ recipeId: 'beetroot-tikki', scheduledDate: today, mealSlot: 'dinner' }),
  });
  assert.equal(planReschedule.status, 201);
  const planAfterReschedule = await json('/plan', { headers: hdr });
  const dinnerRows = planAfterReschedule.body.entries.filter(
    (e) => e.scheduled_date === today && e.meal_slot === 'dinner',
  );
  assert.equal(dinnerRows.length, 1);
  assert.equal(dinnerRows[0].id, planReschedule.body.entry.id);

  // Privacy deletion cascade removes the test user cleanly
  const del = await json('/auth/me', { method: 'DELETE', headers: hdr });
  assert.equal(del.status, 200);
  assert.equal(del.body.deleted, true);

  const afterDel = await json('/auth/me', { headers: hdr });
  assert.equal(afterDel.status, 401);
});

test('Auth, validation, ownership and refresh rotation hold', async () => {
  // Validation: weak password and malformed email are rejected before any row is written.
  const weak = await json('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email: `weak-${Date.now()}@cookin.app`, password: 'short', displayName: 'Weak' }),
  });
  assert.equal(weak.status, 400);

  // Default closed: protected routes reject anonymous callers.
  const anon = await json('/stock');
  assert.equal(anon.status, 401);
  const anonRecipes = await json('/recipes');
  assert.equal(anonRecipes.status, 401);
  const anonPlan = await json('/plan');
  assert.equal(anonPlan.status, 401);
  const anonShop = await json('/shopping');
  assert.equal(anonShop.status, 401);

  const email = `audit-${Date.now()}@cookin.app`;
  const signup = await json('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password: 'cookin-audit-password', displayName: 'Audit Student' }),
  });
  assert.equal(signup.status, 201);
  const hdr = { authorization: `Bearer ${signup.body.accessToken}` };

  // Non-demo accounts start empty and are not seeded with demo history.
  const freshLogs = await json('/logs', { headers: hdr });
  assert.equal(freshLogs.status, 200);
  assert.equal(freshLogs.body.logs.length, 0);
  const freshReceipt = await json('/agent/receipt', { headers: hdr });
  assert.equal(freshReceipt.body.mealsCooked, 0);

  // Refresh rotation: the new pair works and the old refresh token is dead.
  const rotated = await json('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: signup.body.refreshToken }),
  });
  assert.equal(rotated.status, 200);
  assert.ok(rotated.body.accessToken && rotated.body.refreshToken);
  const replay = await json('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: signup.body.refreshToken }),
  });
  assert.equal(replay.status, 401);
  const hdr2 = { authorization: `Bearer ${rotated.body.accessToken}` };

  // Duplicate signup is a 409, not a crash.
  const dup = await json('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password: 'cookin-audit-password', displayName: 'Again' }),
  });
  assert.equal(dup.status, 409);

  // Pantry CRUD: add, list, toggle, reject a bad id, delete.
  const added = await json('/stock/items', {
    method: 'POST',
    headers: hdr2,
    body: JSON.stringify({ name: 'Paneer', quantity: '200 g', category: 'Dairy & Eggs', status: 'available' }),
  });
  assert.equal(added.status, 201);
  const stockId = added.body.item.id;
  assert.ok(stockId);
  const patched = await json('/stock/items', {
    method: 'PATCH',
    headers: hdr2,
    body: JSON.stringify({ id: stockId, status: 'to_buy' }),
  });
  assert.equal(patched.status, 200);
  const listed = await json('/stock', { headers: hdr2 });
  assert.equal(listed.body.items.find((i) => i.id === stockId).status, 'to_buy');
  const missing = await json('/stock/items', {
    method: 'PATCH',
    headers: hdr2,
    body: JSON.stringify({ id: '00000000-0000-4000-8000-000000000000', status: 'available' }),
  });
  assert.equal(missing.status, 404);
  const badId = await json('/stock/items', {
    method: 'PATCH',
    headers: hdr2,
    body: JSON.stringify({ id: 'not-a-uuid', status: 'available' }),
  });
  assert.equal(badId.status, 400);
  const removed = await json(`/stock/items/${stockId}`, { method: 'DELETE', headers: hdr2 });
  assert.equal(removed.status, 200);

  // Plan: malformed recipe ids are rejected, catalog slugs schedule, and another user cannot touch the entry.
  const recipes = await json('/recipes', { headers: hdr2 });
  assert.ok(recipes.body.recipes.length > 0);
  const recipeId = recipes.body.recipes[0].id;
  const bogus = await json('/plan/entries', {
    method: 'POST',
    headers: hdr2,
    body: JSON.stringify({ recipeId: 'invalid recipe id!', scheduledDate: '2026-12-20', mealSlot: 'dinner' }),
  });
  assert.equal(bogus.status, 400);
  const planned = await json('/plan/entries', {
    method: 'POST',
    headers: hdr2,
    body: JSON.stringify({ recipeId, scheduledDate: '2026-12-20', mealSlot: 'dinner' }),
  });
  assert.equal(planned.status, 201);
  const entryId = planned.body.entry.id;

  // Shopping and plan bodies are validated before any write.
  const badShop = await json('/shopping/items', {
    method: 'POST',
    headers: hdr2,
    body: JSON.stringify({ items: [] }),
  });
  assert.equal(badShop.status, 400);
  const badPlan = await json('/plan/entries', {
    method: 'POST',
    headers: hdr2,
    body: JSON.stringify({ recipeId: 'beetroot-tikki', scheduledDate: '20-12-2026', mealSlot: 'dinner' }),
  });
  assert.equal(badPlan.status, 400);

  const other = await json('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email: `other-${Date.now()}@cookin.app`, password: 'cookin-other-password', displayName: 'Other' }),
  });
  const otherHdr = { authorization: `Bearer ${other.body.accessToken}` };
  const steal = await json('/plan/entries', {
    method: 'PATCH',
    headers: otherHdr,
    body: JSON.stringify({ id: entryId, status: 'completed' }),
  });
  assert.equal(steal.status, 404);
  const mine = await json('/plan/entries', {
    method: 'PATCH',
    headers: hdr2,
    body: JSON.stringify({ id: entryId, status: 'completed' }),
  });
  assert.equal(mine.status, 200);

  // A rejected CORS origin is a clean 403; unknown API routes return JSON 404 (even behind SPA fallback).
  const cors = await fetch(`${BASE}/health`, { headers: { origin: 'https://evil.example' } });
  assert.equal(cors.status, 403);
  const unknown = await json('/auth/no-such-route');
  assert.equal(unknown.status, 404);

  // Clean up both accounts.
  await json('/auth/me', { method: 'DELETE', headers: hdr2 });
  await json('/auth/me', { method: 'DELETE', headers: otherHdr });
});

test('Demo starter plan and shop list persist across logins', async () => {
  const email = `demo-smoke-${Date.now()}@cookin.app`;
  const password = 'cookin-demo-password';
  const signup = await json('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, displayName: 'Demo Student' }),
  });
  assert.equal(signup.status, 201);
  const hdr = { authorization: `Bearer ${signup.body.accessToken}` };

  const seededShop = await json('/shopping', { headers: hdr });
  assert.equal(seededShop.body.items.length, 2);
  const seededPlan = await json('/plan', { headers: hdr });
  assert.equal(seededPlan.body.entries.length, 7);

  // Remove one starter item, then log in again as a new device would.
  const removedId = seededShop.body.items[0].id;
  const removed = await json(`/shopping/items/${removedId}`, { method: 'DELETE', headers: hdr });
  assert.equal(removed.status, 200);

  const login = await json('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  assert.equal(login.status, 200);
  const hdr2 = { authorization: `Bearer ${login.body.accessToken}` };
  const afterLogin = await json('/shopping', { headers: hdr2 });
  assert.equal(afterLogin.body.items.length, 1);
  assert.ok(!afterLogin.body.items.some((i) => i.id === removedId));

  await json('/auth/me', { method: 'DELETE', headers: hdr2 });
});

