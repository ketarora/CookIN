#!/usr/bin/env node
/**
 * Export sanitized live Swiggy MCP wire traces from a running Cook In API
 * instance (after completing OTP in the Profile -> Swiggy MCP Hub flow) into
 * research/live-trace.json for competition evidence & appendix verification.
 *
 * Usage:
 *   node research/export-trace.mjs --token <bearer_jwt>
 *   node research/export-trace.mjs --email <user@college.edu> --password <pass>
 *   COOKIN_TOKEN=<jwt> node research/export-trace.mjs --api http://127.0.0.1:8787
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.join(__dirname, 'live-trace.json');

function arg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : undefined;
}

async function loginForToken(apiBase, email, password) {
  const res = await fetch(`${apiBase}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.token) {
    throw new Error(`Login failed (${res.status}): ${body.error || 'missing token'}`);
  }
  return body.token;
}

async function fetchJson(url, token) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(url, { headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`${url} -> HTTP ${res.status}: ${body.error || body.message || res.statusText}`);
    err.status = res.status;
    throw err;
  }
  return body;
}

async function main() {
  const apiBase = (arg('--api') || process.env.COOKIN_API_URL || 'http://127.0.0.1:8787').replace(/\/+$/, '');
  const outFile = arg('--out') ? path.resolve(process.cwd(), arg('--out')) : OUT_PATH;

  let token = arg('--token') || process.env.COOKIN_TOKEN;
  const email = arg('--email') || process.env.COOKIN_EMAIL;
  const password = arg('--password') || process.env.COOKIN_PASSWORD;

  if (!token && email && password) {
    token = await loginForToken(apiBase, email, password);
  }

  if (!token) {
    console.error(
      'Missing auth token.\n' +
        'Pass --token <jwt>, set COOKIN_TOKEN, or pass --email <email> --password <password>.\n' +
        'Tip: Open DevTools -> Application -> Local Storage on http://127.0.0.1:4321 and copy "cookin.token".'
    );
    process.exit(1);
  }

  const tracePayload = await fetchJson(`${apiBase}/swiggy/trace`, token);
  let ecosystem = null;
  try {
    ecosystem = await fetchJson(`${apiBase}/swiggy/ecosystem`, token);
  } catch {
    // Non-fatal if server version omits /ecosystem or hasn't hydrated yet
  }

  const trace = Array.isArray(tracePayload.trace) ? tracePayload.trace : [];
  const status = tracePayload.status || { live: false, transport: 'disconnected', note: 'unknown' };

  const output = {
    capturedAt: new Date().toISOString(),
    apiBase,
    status,
    totalEntries: trace.length,
    ecosystem: ecosystem
      ? {
          totalAdvertisedTools: ecosystem.totalAdvertisedTools,
          servers: (ecosystem.servers || []).map((s) => ({
            id: s.id,
            name: s.name,
            connected: s.connected,
            toolCount: s.toolCount,
            advertisedTools: s.advertisedTools,
          })),
        }
      : null,
    trace,
  };

  await fs.writeFile(outFile, JSON.stringify(output, null, 2) + '\n', 'utf8');

  console.log(`Saved ${outFile}`);
  console.log(`Transport: ${status.transport} (live=${Boolean(status.live)}) — ${trace.length} trace entries`);
  if (!status.live || trace.length === 0) {
    console.warn(
      'WARNING: Swiggy OAuth session is not connected or no live calls have executed yet.\n' +
        'Connect via Profile -> Swiggy MCP Hub (complete phone OTP), trigger a Fork search / Instamart add, then re-run.'
    );
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
