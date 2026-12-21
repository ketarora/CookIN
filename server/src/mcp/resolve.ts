import { ApiError } from '../lib/http';
import { accessToken, disconnect } from './oauth';
import { forgetClients, liveClient, type Domain } from './client';

/** App-level intents mapped onto live Swiggy Builders Club MCP servers (Food, Instamart, Dineout, Scenes). */
export type Intent =
  | 'searchProducts'
  | 'viewCart'
  | 'updateCart'
  | 'checkout'
  | 'orderHistory'
  | 'deliveryStatus'
  | 'searchRestaurants'
  | 'searchMenu'
  | 'placeFoodOrder'
  | 'searchDineout'
  | 'bookTable'
  | 'searchScenes'
  | 'bookScene';

/** Preferred tool-name patterns per intent, most specific first. */
const PATTERNS: Record<Intent, RegExp[]> = {
  searchProducts: [/^search_products$/i, /product.*search|search.*product|search.*item/i, /^search$/i],
  viewCart: [/^(view|get)_cart$/i, /cart.*(view|get)|(view|get).*cart/i],
  // Exact names first: a greedy /add_.*cart/ matches add_gift_pack_to_cart.
  updateCart: [/^update_cart$/i, /^add_to_cart$/i, /^add_items?$/i, /^set_cart$/i],
  checkout: [/^checkout$/i, /^place_order$/i, /confirm.*order/i],
  orderHistory: [/^get_orders$/i, /order.*histor/i, /past.*order/i],
  deliveryStatus: [/^get_delivery_status$/i, /delivery.*(status|track)/i, /track.*order/i],
  searchRestaurants: [/^search_restaurants$/i, /restaurant.*search|search.*restaurant/i],
  searchMenu: [/^search_menu$/i, /menu.*search|search.*menu|search.*dish/i],
  placeFoodOrder: [/^place_food_order$/i, /place.*(food|order)/i],
  // Real Dineout names: search_restaurants_dineout, render_restaurants_dineout, book_table.
  searchDineout: [/^search_restaurants_dineout$/i, /^render_restaurants_dineout$/i, /search.*restaurant/i],
  bookTable: [/^book_table$/i, /^create_cart$/i, /book.*table|reserve/i],
  searchScenes: [/search.*(scene|event|experience)|list_scenes|discover/i, /search|list|find/i],
  bookScene: [/book.*(scene|event|ticket)|reserve/i],
};

export function domainForIntent(intent: Intent): Domain {
  if (intent === 'searchRestaurants' || intent === 'searchMenu' || intent === 'placeFoodOrder') return 'food';
  if (intent === 'searchDineout' || intent === 'bookTable') return 'dineout';
  if (intent === 'searchScenes' || intent === 'bookScene') return 'scenes';
  return 'instamart';
}

/** A tool as the Swiggy server advertises it. */
export type DiscoveredTool = { name: string; description?: string; inputSchema?: unknown };

/** Cached live tool catalogues, keyed by user and domain. */
const toolCache = new Map<string, { at: number; tools: DiscoveredTool[] }>();
// A tool catalogue changes when Swiggy ships a release, not between screens.
const CACHE_MS = 30 * 60_000;

/**
 * Lists a domain's tools, cached to avoid a handshake per call.
 * Everything that needs the catalogue (intent resolution, the checkout screen,
 * the ecosystem panel) reads this one cache: four servers listing tools on every
 * screen load is exactly the burst that earns a 429 from Swiggy's limiter.
 * A stale catalogue beats a failed request — discovery outages should not read
 * as "0 tools, down".
 */
export async function toolList(userId: string, domain: Domain): Promise<DiscoveredTool[]> {
  const key = `${domain}:${userId}`;
  const hit = toolCache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.tools;

  try {
    const client = liveClient(domain, userId, () => accessToken(userId), () => {
      disconnect(userId);
      clearToolCache(userId);
      forgetClients(userId);
    });
    const tools = (await client.listTools()) as DiscoveredTool[];
    if (tools.length > 0) toolCache.set(key, { at: Date.now(), tools });
    return tools;
  } catch (err) {
    if (err instanceof ApiError && err.status === 428) throw err;
    if (hit) {
      console.warn('[mcp:resolve] discovery failed, serving cached tool list for', domain);
      return hit.tools;
    }
    if (err instanceof ApiError) throw err;
    const message = err instanceof Error ? err.message : String(err);
    throw new ApiError(502, `Swiggy ${domain} discovery failed: ${message.slice(0, 120)}`);
  }
}

/** Lists tool names for a domain from the shared catalogue cache. */
async function toolNames(userId: string, domain: Domain): Promise<string[]> {
  return (await toolList(userId, domain)).map((tool) => tool.name);
}

/** Clears the resolved-tool cache, e.g. after reconnecting. */
export function clearToolCache(userId: string): void {
  for (const key of [...toolCache.keys()]) {
    if (key.endsWith(`:${userId}`)) toolCache.delete(key);
  }
}

/**
 * Finds the real tool name for an intent by matching the live catalogue.
 * Throws a 501 with the available names when Swiggy has no equivalent, which is
 * more useful than calling a guessed name and getting an opaque tool error.
 */
export async function resolveTool(userId: string, intent: Intent): Promise<{ name: string; domain: Domain }> {
  const domain = domainForIntent(intent);
  const names = await toolNames(userId, domain);

  for (const pattern of PATTERNS[intent]) {
    const match = names.find((name) => pattern.test(name));
    if (match) return { name: match, domain };
  }
  console.error('[mcp:resolve]', intent, 'not found in', domain, names.join(', '));
  throw new ApiError(501, `Swiggy ${domain} does not expose a tool for "${intent}"`);
}
