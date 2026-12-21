import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import { config } from '../config';
import { db } from '../db';
import { ApiError } from '../lib/http';

/** Swiggy's authorization server, taken from its published discovery document. */
const ISSUER = 'https://mcp.swiggy.com/auth';
const AUTHORIZE = 'https://mcp.swiggy.com/auth/authorize';
const TOKEN = 'https://mcp.swiggy.com/auth/token';
const REGISTER = 'https://mcp.swiggy.com/auth/register';
const CHECK_REDIRECT_URI = 'https://mcp.swiggy.com/auth/check-redirect-uri';
export const BUILDERS_ACCESS_URL = 'https://mcp.swiggy.com/builders/access/';
const RESOURCE = 'https://mcp.swiggy.com';
const SCOPE = 'mcp:tools mcp:resources mcp:prompts';

/** The redirect the browser comes back to. Must match the registered URI exactly. */
export function redirectUri(): string {
  const base =
    process.env.API_BASE_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    `http://127.0.0.1:${config.PORT}`;
  return `${base.replace(/\/$/, '')}/swiggy/callback`;
}

/** Raised when the user has not completed (or has lost) the Swiggy handshake. */
export class SwiggyNotConnected extends ApiError {
  constructor() {
    super(428, 'Swiggy account not connected');
  }
}

/* ---------------- token sealing ---------------- */

const sealKey = createHash('sha256').update(`swiggy:${config.JWT_SECRET}`).digest();

/** Encrypts a token for storage as iv.tag.ciphertext (base64url). */
function seal(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', sealKey, iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), ct].map((b) => b.toString('base64url')).join('.');
}

/** Decrypts a sealed token, throwing if the record was tampered with. */
function open(sealed: string): string {
  const [iv, tag, ct] = sealed.split('.').map((part) => Buffer.from(part, 'base64url'));
  if (!iv || !tag || !ct) throw new SwiggyNotConnected();
  const decipher = createDecipheriv('aes-256-gcm', sealKey, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
}

/* ---------------- dynamic client registration ---------------- */

/** Registers (once) and returns the client id Swiggy issues for this deployment. */
async function clientId(): Promise<string> {
  const uri = redirectUri();
  const row = db.prepare('SELECT client_id FROM swiggy_clients WHERE id = ?').get(uri) as
    | { client_id: string }
    | undefined;
  if (row) return row.client_id;

  const res = await fetch(REGISTER, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      client_name: 'Cook In',
      redirect_uris: [uri],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      scope: SCOPE,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    console.error('[swiggy:register]', res.status, (await res.text()).slice(0, 200));
    throw new ApiError(502, 'Swiggy client registration failed');
  }
  const json = (await res.json()) as { client_id?: string };
  if (!json.client_id) throw new ApiError(502, 'Swiggy returned no client id');
  db.prepare('INSERT OR REPLACE INTO swiggy_clients (id,client_id,registered_at) VALUES (?,?,?)').run(
    uri, json.client_id, new Date().toISOString(),
  );
  return json.client_id;
}

/* ---------------- authorization code flow ---------------- */

/** Checks Swiggy's documented preflight endpoint to see whether `uri` is allowlisted. */
async function isRedirectWhitelisted(uri: string): Promise<boolean> {
  try {
    const res = await fetch(`${CHECK_REDIRECT_URI}?redirect_uri=${encodeURIComponent(uri)}`, {
      signal: AbortSignal.timeout(2_500),
    });
    if (!res.ok) return true;
    const data = (await res.json()) as { whitelisted?: boolean };
    return data.whitelisted !== false;
  } catch {
    return true;
  }
}

/** Starts the handshake and returns the URL the user must open to approve access. */
export async function beginAuth(userId: string): Promise<{
  url: string;
  state: string;
  redirectUri: string;
  whitelisted: boolean;
  buildersAccessUrl: string;
}> {
  const uri = redirectUri();
  const [cid, whitelisted] = await Promise.all([clientId(), isRedirectWhitelisted(uri)]);
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const state = randomUUID();

  db.prepare(
    'INSERT INTO swiggy_pending (state,user_id,verifier,redirect_uri,created_at) VALUES (?,?,?,?,?)',
  ).run(state, userId, verifier, uri, new Date().toISOString());

  const url = new URL(AUTHORIZE);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', cid);
  url.searchParams.set('redirect_uri', uri);
  url.searchParams.set('code_challenge', challenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('scope', SCOPE);
  url.searchParams.set('state', state);
  url.searchParams.set('resource', RESOURCE);
  return {
    url: url.toString(),
    state,
    redirectUri: uri,
    whitelisted,
    buildersAccessUrl: BUILDERS_ACCESS_URL,
  };
}

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
};

/** Exchanges the authorization code for tokens and stores the session. */
export async function completeAuth(code: string, state: string): Promise<{ ok: true }> {
  const pending = db
    .prepare('SELECT user_id, verifier, redirect_uri, created_at FROM swiggy_pending WHERE state = ?')
    .get(state) as { user_id: string; verifier: string; redirect_uri: string; created_at: string } | undefined;
  if (!pending) throw new ApiError(400, 'Unknown or already-used authorization state');

  // Ten minutes is plenty for a phone OTP round trip.
  if (Date.now() - new Date(pending.created_at).getTime() > 600_000) {
    db.prepare('DELETE FROM swiggy_pending WHERE state = ?').run(state);
    throw new ApiError(400, 'This approval link expired — start the connection again');
  }
  db.prepare('DELETE FROM swiggy_pending WHERE state = ?').run(state);

  const cid = await clientId();
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: cid,
    redirect_uri: pending.redirect_uri,
    code_verifier: pending.verifier,
    resource: RESOURCE,
  });

  const res = await fetch(TOKEN, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) {
    console.error('[swiggy:token]', res.status, (await res.text()).slice(0, 300));
    throw new ApiError(502, 'Swiggy rejected the authorization code');
  }
  storeSession(pending.user_id, (await res.json()) as TokenResponse);
  return { ok: true };
}

/** Persists a token response for a user, sealing both tokens. */
function storeSession(userId: string, tokens: TokenResponse): void {
  const expiresAt = new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000).toISOString();
  db.prepare(
    `INSERT INTO swiggy_sessions (user_id,access_token,refresh_token,expires_at,scope,connected_at)
     VALUES (?,?,?,?,?,?)
     ON CONFLICT(user_id) DO UPDATE SET
       access_token = excluded.access_token,
       refresh_token = COALESCE(excluded.refresh_token, swiggy_sessions.refresh_token),
       expires_at = excluded.expires_at,
       scope = excluded.scope,
       connected_at = excluded.connected_at`,
  ).run(
    userId, seal(tokens.access_token), tokens.refresh_token ? seal(tokens.refresh_token) : null,
    expiresAt, tokens.scope ?? SCOPE, new Date().toISOString(),
  );
}

/* ---------------- session access ---------------- */

/** Describes the current session without exposing token material. */
export function sessionInfo(userId: string): { connected: boolean; expiresAt?: string; scope?: string } {
  const row = db
    .prepare('SELECT expires_at, scope FROM swiggy_sessions WHERE user_id = ?')
    .get(userId) as { expires_at: string; scope: string } | undefined;
  if (!row) return { connected: false };
  return { connected: true, expiresAt: row.expires_at, scope: row.scope };
}

/** Removes the stored session, forcing a fresh handshake next time. */
export function disconnect(userId: string): void {
  db.prepare('DELETE FROM swiggy_sessions WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM swiggy_pending WHERE user_id = ?').run(userId);
}

/** Uses the refresh token to mint a new access token, rotating the stored session. */
async function refresh(userId: string, refreshToken: string): Promise<string> {
  const cid = await clientId();
  const res = await fetch(TOKEN, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: cid,
      resource: RESOURCE,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    console.error('[swiggy:refresh]', res.status, (await res.text()).slice(0, 200));
    disconnect(userId);
    throw new SwiggyNotConnected();
  }
  const tokens = (await res.json()) as TokenResponse;
  storeSession(userId, tokens);
  return tokens.access_token;
}

/** Returns a usable access token, refreshing when it is within a minute of expiry. */
export async function accessToken(userId: string): Promise<string> {
  const row = db
    .prepare('SELECT access_token, refresh_token, expires_at FROM swiggy_sessions WHERE user_id = ?')
    .get(userId) as { access_token: string; refresh_token: string | null; expires_at: string } | undefined;
  if (!row) throw new SwiggyNotConnected();

  if (new Date(row.expires_at).getTime() - Date.now() > 60_000) {
    try {
      return open(row.access_token);
    } catch {
      disconnect(userId);
      throw new SwiggyNotConnected();
    }
  }
  if (!row.refresh_token) {
    disconnect(userId);
    throw new SwiggyNotConnected();
  }
  let refreshToken: string;
  try {
    refreshToken = open(row.refresh_token);
  } catch {
    // A tampered or undecryptable token is the same as a dead session.
    disconnect(userId);
    throw new SwiggyNotConnected();
  }
  return refresh(userId, refreshToken);
}
