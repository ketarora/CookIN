import { ApiError } from '../lib/http';
import { accessToken, disconnect, sessionInfo, SwiggyNotConnected } from './oauth';
import { forgetClients, liveClient, SWIGGY_SERVERS, type Domain } from './client';
import { clearToolCache, domainForIntent, resolveTool, toolList, type DiscoveredTool, type Intent } from './resolve';
import { recordTrace } from './trace';

/** A tool call plus its measured latency — surfaced in the UI as evidence. */
export type ToolCall = {
  tool: string;
  domain: Domain;
  transport: 'live';
  ok: boolean;
  latencyMs: number;
  args: Record<string, unknown>;
  /** Present when Swiggy accepted the transport call but rejected the request. */
  error?: string;
};

/** Instamart tools that require the user's delivery address as an argument. */
const ADDRESS_TOOLS = new Set([
  'search_products',
  'get_cart',
  'update_cart',
  'clear_cart',
  'checkout',
  'confirm_order',
  'get_orders',
  'get_payment_options',
  'add_gift_pack_to_cart',
]);

/** Pulls an address array out of whichever envelope a server chose to use. */
function addressList(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  if (!data || typeof data !== 'object') return [];
  const obj = data as Record<string, unknown>;
  for (const key of ['addresses', 'addressList', 'results', 'items', 'data']) {
    const value = obj[key];
    if (Array.isArray(value)) return value as Record<string, unknown>[];
    if (value && typeof value === 'object') {
      const nested = (value as Record<string, unknown>).addresses;
      if (Array.isArray(nested)) return nested as Record<string, unknown>[];
    }
  }
  return [];
}

/**
 * Detects a tool-level rejection. Swiggy returns HTTP 200 with
 * {success:false, error:{message}} for business errors such as a missing
 * address, so a transport-level success on its own is not evidence of success.
 */
function toolFailure(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const obj = data as { success?: boolean; error?: unknown; message?: string };
  if (obj.success === false) {
    const err = obj.error;
    if (typeof err === 'string') return err;
    if (err && typeof err === 'object') {
      const message = (err as { message?: string }).message;
      if (message) return message;
    }
    return obj.message ?? 'Swiggy rejected the request';
  }
  if (obj.error && obj.success !== true) {
    const err = obj.error;
    if (typeof err === 'string') return err;
    if (err && typeof err === 'object') {
      return (err as { message?: string }).message ?? 'Swiggy rejected the request';
    }
  }
  return null;
}

/** A delivery address in the shape Instamart's cart tools expect. */
export type DeliveryAddress = { id: string; latitude?: number; longitude?: number };

type AddressBook = { at: number; list: DeliveryAddress[]; index: number };

const books = new Map<string, AddressBook>();

function toAddress(row: Record<string, unknown>): DeliveryAddress | null {
  const id = (row.id ?? row.addressId ?? null) as string | null;
  if (!id) return null;
  const lat = Number(row.latitude ?? row.lat);
  const lng = Number(row.longitude ?? row.lng);
  return {
    id,
    ...(Number.isFinite(lat) && lat !== 0 ? { latitude: lat } : {}),
    ...(Number.isFinite(lng) && lng !== 0 ? { longitude: lng } : {}),
  };
}

/**
 * The account's addresses plus the index currently in use. Some saved
 * addresses are outside Instamart's delivery zone, so the caller rotates
 * through them rather than failing the whole flow on the first one.
 */
async function addressBook(userId: string): Promise<AddressBook> {
  const hit = books.get(userId);
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit;
  let list: DeliveryAddress[] = [];
  try {
    const { data } = await mcpCall('get_addresses', {}, userId, 'instamart');
    list = addressList(data)
      .map(toAddress)
      .filter((address): address is DeliveryAddress => address !== null);
  } catch (err) {
    // An empty address list is a real state (new account), so a shape problem is
    // swallowed. A throttled or unauthenticated lookup is not: swallowing it made
    // cart writes fail later with a confusing "addressId is required".
    const status = err instanceof ApiError ? err.status : 0;
    if (status === 429 || status === 401 || status === 403 || status === 428) throw err;
    list = [];
  }
  const book: AddressBook = { at: Date.now(), list, index: 0 };
  books.set(userId, book);
  return book;
}

/** Resolves (and caches) the address currently in use. */
export async function ensureAddress(userId: string): Promise<DeliveryAddress | null> {
  const book = await addressBook(userId);
  return book.list[book.index] ?? null;
}

/** Resolves (and caches) only the address id currently in use. */
export async function ensureAddressId(userId: string): Promise<string | null> {
  return (await ensureAddress(userId))?.id ?? null;
}

/** Raw address list for the connected account (used by the checkout screen). */
export async function mcpAddresses(userId: string): Promise<unknown> {
  const { data } = await mcpCall('get_addresses', {}, userId, 'instamart');
  return data;
}

/** Drops cached addresses, e.g. after the user changes them in Swiggy. */
export function clearAddressCache(userId: string): void {
  books.delete(userId);
}

/** Unwraps the { structuredContent | content[0].text } envelope MCP servers return. */
function unwrap(result: unknown): unknown {
  const r = result as { structuredContent?: unknown; content?: { text?: string }[] } | undefined;
  if (r?.structuredContent !== undefined) return r.structuredContent;
  const text = r?.content?.[0]?.text;
  if (typeof text === 'string') {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return r;
}

/**
 * Single entry point for every Swiggy capability call across Food, Instamart, Dineout & Scenes.
 * An unconnected account raises HTTP 428 so the UI offers live OAuth instead of faking data.
 */
export async function mcpCall(
  tool: string,
  args: Record<string, unknown>,
  userId: string,
  domain: Domain = 'instamart',
): Promise<{ data: unknown; call: ToolCall }> {
  const started = Date.now();
  const client = liveClient(domain, userId, () => accessToken(userId), () => {
    disconnect(userId);
    clearToolCache(userId);
    forgetClients(userId);
    books.delete(userId);
  });

  // Instamart rejects most tools when the delivery address is missing, and
  // rejects the call entirely when the selected address is not serviceable.
  const needsAddress =
    domain === 'instamart' && ADDRESS_TOOLS.has(tool) && args.addressId === undefined;
  const book = needsAddress ? await addressBook(userId) : null;

  try {
    for (let attempt = 0; ; attempt += 1) {
      const address = book?.list[book.index] ?? null;
      const callArgs = address
        ? {
            ...args,
            addressId: address.id,
            // Cart writes validate `selectedAddressId`; update_cart also wants coordinates.
            selectedAddressId: address.id,
            ...(address.latitude !== undefined ? { latitude: address.latitude } : {}),
            ...(address.longitude !== undefined ? { longitude: address.longitude } : {}),
          }
        : args;

      const data = unwrap(await client.callTool(tool, callArgs));
      const latencyMs = Date.now() - started;
      const failure = toolFailure(data);

      // Rotate to another saved address before giving up on a delivery-zone miss.
      const unserviceable = failure !== null && /serviceable|different delivery address/i.test(failure);
      // Cap rotation: an account with ten saved addresses must not become ten
      // live calls — that trips Swiggy's rate limiter (HTTP 429).
      if (book && unserviceable && attempt < Math.min(book.list.length, 3) - 1) {
        book.index = (book.index + 1) % book.list.length;
        continue;
      }

      recordTrace(userId, {
        at: new Date().toISOString(),
        domain,
        method: 'tools/call',
        tool,
        ok: !failure,
        latencyMs,
        argKeys: Object.keys(callArgs),
        summary: failure
          ? `error: ${failure}`
          : Array.isArray(data)
            ? `array(${data.length})`
            : data && typeof data === 'object'
              ? `keys[${Object.keys(data as Record<string, unknown>).slice(0, 6).join(',')}]`
              : typeof data,
      });

      return {
        data,
        call: {
          tool,
          domain,
          transport: 'live',
          ok: !failure,
          latencyMs,
          args: callArgs,
          ...(failure ? { error: failure } : {}),
        },
      };
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const message = err instanceof Error ? err.message : String(err);
    console.error('[mcp]', domain, tool, message);
    if (/\b(401|403)\b|unauthori|invalid.?token/i.test(message)) {
      disconnect(userId);
      clearToolCache(userId);
      forgetClients(userId);
      books.delete(userId);
      throw new SwiggyNotConnected();
    }
    // Surface the rate limit as itself; a 502 hides the one thing the user can act on.
    if (/\b429\b/.test(message)) {
      throw new ApiError(429, 'Swiggy is rate-limiting requests right now. Wait about a minute and try again.');
    }
    throw new ApiError(502, `Swiggy ${domain} (${tool}): ${message.slice(0, 120)}`);
  }
}

/** Resolves an app intent to a real tool on its matching Swiggy MCP server, calls it, and traces it. */
export async function mcpIntent(
  intent: Intent,
  args: Record<string, unknown>,
  userId: string,
): Promise<{ data: unknown; call: ToolCall }> {
  const domain = domainForIntent(intent);
  const { name } = await resolveTool(userId, intent);
  return mcpCall(name, args, userId, domain);
}

/** Lists tools exposed by one Swiggy MCP domain for the connected user. */
export async function mcpTools(
  userId: string,
  domain: Domain = 'instamart',
): Promise<DiscoveredTool[]> {
  const started = Date.now();
  // Served from the shared catalogue cache: the ecosystem panel and the checkout
  // screen both read it, so four servers are not re-handshaked per screen.
  const list = await toolList(userId, domain);
  recordTrace(userId, {
    at: new Date().toISOString(),
    domain,
    method: 'tools/list',
    tool: 'tools/list',
    ok: true,
    latencyMs: Date.now() - started,
    argKeys: [],
    summary: `${list.length} tools`,
  });
  return list;
}

/** Lists discovered tools across all 4 Swiggy Builders Club MCP servers when connected. */
export async function mcpEcosystem(userId: string) {
  const info = sessionInfo(userId);
  const domains: Domain[] = ['food', 'instamart', 'dineout', 'scenes'];
  const servers: {
    domain: Domain;
    status: 'disconnected' | 'live' | 'error';
    discoveredTools: string[];
    error?: string;
    label: string;
    endpoint: string;
    advertisedTools: number;
  }[] = [];
  // Sequential on purpose: four parallel handshakes from one account is exactly
  // the burst that earns a 429 from Swiggy's limiter.
  for (const domain of domains) {
    const meta = SWIGGY_SERVERS[domain];
    if (!info.connected) {
      servers.push({ domain, ...meta, status: 'disconnected', discoveredTools: [] });
      continue;
    }
    try {
      const list = await mcpTools(userId, domain);
      servers.push({ domain, ...meta, status: 'live', discoveredTools: list.map((t) => t.name) });
    } catch (err) {
      servers.push({
        domain,
        ...meta,
        status: 'error',
        error: err instanceof Error ? err.message : 'Discovery failed',
        discoveredTools: [],
      });
    }
  }
  return {
    connected: info.connected,
    totalAdvertisedTools: servers.reduce((s, d) => s + d.advertisedTools, 0),
    servers,
  };
}

/** Describes the connection state for the UI's status chip. */
export function mcpStatus(userId: string): {
  live: boolean;
  transport: 'live' | 'disconnected';
  note: string;
  expiresAt?: string;
} {
  const info = sessionInfo(userId);
  return info.connected
    ? { live: true, transport: 'live', note: 'Connected to Swiggy MCP (4 servers)', expiresAt: info.expiresAt }
    : { live: false, transport: 'disconnected', note: 'Swiggy account not connected' };
}
