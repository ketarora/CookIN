import { config } from '../config';
import { ApiError } from '../lib/http';
import { SwiggyNotConnected } from './oauth';

/**
 * MCP client for Swiggy's streamable-HTTP servers.
 *
 * Swiggy's Builders Club endpoints are aggressively rate limited (HTTP 429), and
 * they limit per caller, not per user — so a burst from one account slows every
 * account. Three rules keep us inside that budget:
 *   1. every request to every Swiggy endpoint goes through ONE serial queue with a
 *      gap — the budget is per caller, so per-endpoint queues still burst four
 *      domains at once when a screen loads the ecosystem panel;
 *   2. a 429 is retried with `Retry-After`/exponential backoff, and the whole
 *      account is cooled down so nothing else is sent during the penalty window;
 *   3. read-only tools are cached briefly, so a screen that mounts twice costs
 *      one call, not two.
 */
const MIN_GAP_MS = 450;
const MAX_RETRIES = 2;
const CACHE_MS = 45_000;
const CACHE_MAX_ENTRIES = 300;

/** Tools whose result can safely be reused for a few seconds. */
const CACHEABLE =
  /^(search_products|get_addresses|get_cart|view_cart|get_orders|get_delivery_status|your_go_to_items|search_restaurants_dineout|get_restaurant_details|get_available_slots)$/i;

/** One serial queue for every Swiggy endpoint: the rate limit is per caller. */
let chain: Promise<unknown> = Promise.resolve();
let lastSentAt = 0;
/** Global penalty window, set by any endpoint's 429. */
let cooldownUntil = 0;
const readCache = new Map<string, { at: number; value: unknown }>();

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Runs `fn` only after the previous Swiggy request (any server) has finished. */
function paced<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const wait = Math.max(0, lastSentAt + MIN_GAP_MS - Date.now());
    if (wait > 0) await sleep(wait);
    lastSentAt = Date.now();
    return fn();
  });
  // The chain must survive failures, or one error would stall every later call.
  chain = run.then(() => undefined, () => undefined);
  return run;
}

function cooldownLeft(): number {
  return Math.max(0, cooldownUntil - Date.now());
}

function cacheRead(key: string): { hit: true; value: unknown } | { hit: false } {
  const entry = readCache.get(key);
  if (!entry) return { hit: false };
  if (Date.now() - entry.at > CACHE_MS) {
    readCache.delete(key);
    return { hit: false };
  }
  return { hit: true, value: entry.value };
}

function cacheWrite(key: string, value: unknown): void {
  if (readCache.size >= CACHE_MAX_ENTRIES) readCache.clear();
  readCache.set(key, { at: Date.now(), value });
}

const AUTH_ERROR_RE = /unauthori|invalid.?token|token.?expired|expired.?token|access.?denied|not authenticated/i;

export class McpClient {
  private sessionId: string | null = null;
  private nextId = 1;
  private ready: Promise<void> | null = null;

  constructor(
    private readonly endpoint: string,
    private readonly getToken: () => Promise<string>,
    private readonly onUnauthorized?: () => void,
  ) {}

  private resetSession(): void {
    this.ready = null;
    this.sessionId = null;
  }

  private invalidateAndDisconnect(): never {
    this.resetSession();
    this.onUnauthorized?.();
    throw new SwiggyNotConnected();
  }

  /** Runs an MCP operation once, re-initializing if an existing session went stale. */
  private async withSessionRecovery<T>(op: () => Promise<T>): Promise<T> {
    const hadSession = Boolean(this.sessionId);
    try {
      await this.ensureReady();
      return await op();
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      if (!hadSession || status === 428 || status === 429) throw err;
      this.resetSession();
      await this.ensureReady();
      return await op();
    }
  }

  /** Opens the session once; later calls reuse it. */
  private async ensureReady(): Promise<void> {
    if (!this.ready) {
      this.ready = this.initialize().catch((err) => {
        this.resetSession();
        throw err;
      });
    }
    return this.ready;
  }

  /** Performs the MCP handshake and records the session id from response headers. */
  private async initialize(): Promise<void> {
    const res = await this.post({
      jsonrpc: '2.0',
      id: this.nextId++,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'cook-in', version: '1.0.0' },
      },
    });
    const init = await this.readJsonRpc(res).catch(() => null);
    if (init?.error) {
      const msg = init.error.message ?? 'Swiggy MCP initialize failed';
      if (AUTH_ERROR_RE.test(msg)) this.invalidateAndDisconnect();
      this.resetSession();
      throw new Error(msg);
    }
    this.sessionId = res.headers.get('mcp-session-id');
    await this.post({ jsonrpc: '2.0', method: 'notifications/initialized' }, true);
  }

  /** Sends one JSON-RPC message, retrying 429s with backoff. */
  private async post(body: unknown, notification = false): Promise<Response> {
    const token = await this.getToken();

    for (let attempt = 0; ; attempt += 1) {
      const wait = cooldownLeft();
      if (wait > 0) {
        // Don't spend the penalty window on calls that are certain to fail.
        throw new ApiError(
          429,
          `Swiggy asked us to slow down. Try again in about ${Math.ceil(wait / 1000)}s.`,
        );
      }

      const headers: Record<string, string> = {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        authorization: `Bearer ${token}`,
        'mcp-protocol-version': '2025-06-18',
      };
      if (this.sessionId) headers['mcp-session-id'] = this.sessionId;

      let res: Response;
      try {
        res = await paced(() =>
          fetch(this.endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(25_000),
          }),
        );
      } catch (err) {
        this.resetSession();
        throw err;
      }

      if (res.status === 429) {
        await res.text().catch(() => undefined);
        const retryAfter = Number(res.headers.get('retry-after') ?? '');
        const penalty =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter * 1000
            : Math.min(12_000, 2_500 * 2 ** attempt) + Math.floor(Math.random() * 400);
        // Every server shares the caller's budget, so cool all of them down.
        cooldownUntil = Math.max(cooldownUntil, Date.now() + penalty);
        if (attempt >= MAX_RETRIES) {
          throw new ApiError(
            429,
            'Swiggy is rate-limiting requests right now. Wait about a minute and try again.',
          );
        }
        await sleep(penalty);
        continue;
      }

      if (notification) return res;
      if (res.status === 401 || res.status === 403) {
        this.invalidateAndDisconnect();
      }
      if (!res.ok) {
        await res.text().catch(() => undefined);
        this.resetSession();
        throw new Error(`Swiggy MCP responded ${res.status}`);
      }
      return res;
    }
  }

  /** Lists the tools available to the signed-in Swiggy user. */
  async listTools(): Promise<{ name: string; description?: string; inputSchema?: unknown }[]> {
    return this.withSessionRecovery(async () => {
      const res = await this.post({ jsonrpc: '2.0', id: this.nextId++, method: 'tools/list', params: {} });
      const payload = await this.readJsonRpc(res);
      if (payload.error) {
        const msg = payload.error.message ?? 'Swiggy tool discovery error';
        if (AUTH_ERROR_RE.test(msg)) this.invalidateAndDisconnect();
        this.resetSession();
        throw new Error(msg);
      }
      return (payload.result?.tools ?? []) as { name: string; description?: string; inputSchema?: unknown }[];
    });
  }

  /** Invokes one tool and returns its result payload. */
  async callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    const cacheable = CACHEABLE.test(name);
    const key = `${this.endpoint}|${name}|${JSON.stringify(args)}`;
    if (cacheable) {
      const cached = cacheRead(key);
      if (cached.hit) return cached.value;
    }

    const result = await this.withSessionRecovery(async () => {
      const res = await this.post({
        jsonrpc: '2.0',
        id: this.nextId++,
        method: 'tools/call',
        params: { name, arguments: args },
      });
      const payload = await this.readJsonRpc(res);
      if (payload.error) {
        const msg = payload.error.message ?? 'Swiggy tool error';
        if (AUTH_ERROR_RE.test(msg)) this.invalidateAndDisconnect();
        if (/session|initialize/i.test(msg)) this.resetSession();
        throw new Error(msg);
      }
      return payload.result;
    });
    if (cacheable) cacheWrite(key, result);
    return result;
  }

  /** Reads a JSON or SSE JSON-RPC response and extracts the matching message. */
  private async readJsonRpc(res: Response): Promise<{
    result?: Record<string, unknown> & { tools?: unknown[]; structuredContent?: unknown; content?: { text?: string }[] };
    error?: { message?: string };
  }> {
    const text = await res.text();
    const contentType = res.headers.get('content-type') ?? '';
    if (contentType.includes('text/event-stream')) {
      for (const line of text.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        try {
          const parsed = JSON.parse(trimmed.slice(5).trim());
          if (parsed.result || parsed.error) return parsed;
        } catch {
          /* keep scanning frames */
        }
      }
      throw new Error('Swiggy stream contained no JSON-RPC result');
    }
    if (!text.trim()) return {};
    try {
      return JSON.parse(text);
    } catch {
      this.resetSession();
      throw new Error('Swiggy returned an invalid MCP response');
    }
  }
}

export type Domain = 'instamart' | 'food' | 'dineout' | 'scenes';

export const SWIGGY_SERVERS: Record<Domain, { label: string; endpoint: string; advertisedTools: number }> = {
  food: { label: 'Swiggy Food', endpoint: config.SWIGGY_MCP_FOOD_URL, advertisedTools: 20 },
  instamart: { label: 'Instamart', endpoint: config.SWIGGY_MCP_INSTAMART_URL, advertisedTools: 16 },
  dineout: { label: 'Dineout', endpoint: config.SWIGGY_MCP_DINEOUT_URL, advertisedTools: 11 },
  scenes: { label: 'Scenes', endpoint: config.SWIGGY_MCP_SCENES_URL, advertisedTools: 15 },
};

const clients = new Map<string, McpClient>();

/** Returns a cached live client for a user and any of the 4 Swiggy MCP domains. */
export function liveClient(
  domain: Domain,
  userId: string,
  getToken: () => Promise<string>,
  onUnauthorized?: () => void,
): McpClient {
  const key = `${domain}:${userId}`;
  const cached = clients.get(key);
  if (cached) return cached;
  const endpoint = SWIGGY_SERVERS[domain].endpoint;
  const client = new McpClient(endpoint, getToken, onUnauthorized);
  clients.set(key, client);
  return client;
}

/** Forgets cached sessions for a user, e.g. after disconnect. */
export function forgetClients(userId: string): void {
  for (const key of [...clients.keys()]) {
    if (key.endsWith(`:${userId}`)) clients.delete(key);
  }
}

/** Drops cached read results, e.g. after a cart write. */
export function forgetReadCache(): void {
  readCache.clear();
}
