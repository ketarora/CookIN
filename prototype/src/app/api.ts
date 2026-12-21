/**
 * Client for the Cook In API. Handles a demo session transparently so the
 * prototype never shows a login wall during a walkthrough, and refreshes the
 * access token once on a 401 before retrying.
 */

const envApi = (import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL;
const hostedSameOrigin =
  typeof window !== 'undefined' && !/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)
    ? window.location.origin
    : undefined;
const BASE =
  envApi ??
  (window as unknown as { COOKIN_API?: string }).COOKIN_API ??
  hostedSameOrigin ??
  'http://127.0.0.1:8787';

type Session = {
  accessToken: string;
  refreshToken: string;
  email: string;
  password: string;
  displayName: string;
};

const STORAGE_KEY = 'cookin.session.v1';
let session: Session | null = null;

/** A tool call the server reports, surfaced in the UI as evidence. */
export type ToolCall = {
  tool: string;
  domain?: 'instamart' | 'food' | 'dineout' | 'scenes';
  transport: 'live';
  ok: boolean;
  latencyMs: number;
  args: Record<string, unknown>;
};

export type StockItem = {
  id: string;
  name: string;
  quantity: string;
  unit: string;
  category: string;
  status: 'available' | 'to_buy';
  source: string;
  confidence: number | null;
};

export type ScanResult = {
  detected: number;
  added: number;
  items: StockItem[];
  /** Detections below 55% confidence — not saved until the user confirms them. */
  needsConfirmation: { name: string; quantity?: string; unit?: string; category?: string; confidence: number }[];
};

export type AgentResult = {
  decision: 'cook' | 'order';
  headline: string;
  reasoning: string;
  confidence: number;
  timeMinutes: number;
  costRupees: number;
  saveRupees: number;
  healthScore: number;
  missing: { name: string; quantity: string; estPrice: number }[];
  steps: string[];
  source: 'ai' | 'heuristic';
  basket: { skuId: string; spinId?: string; name: string; unit: string; price: number; qty: number }[];
  basketTotal: number;
  estimatedTotal?: number;
  livePriced?: boolean;
  budgetFits: boolean;
  swiggyConnected: boolean;
  /** Set when live pricing degraded (Swiggy throttled) so the UI can say why. */
  pricingNote?: string;
  toolCalls: ToolCall[];
  mcp: { live: boolean; transport: 'live' | 'disconnected'; note: string; expiresAt?: string };
};

export type SwiggySession = {
  connected: boolean;
  live?: boolean;
  note?: string;
  expiresAt?: string;
};

export type CartBill = {
  items: { skuId: string; name: string; brand: string; unit: string; qty: number; price: number; lineTotal: number }[];
  subtotal: number;
  mrpTotal: number;
  savings: number;
  deliveryFee: number;
  handlingFee: number;
  total: number;
  etaMinutes: number;
  toolCall?: ToolCall;
  /** Set when Swiggy accepted the call but refused it for a business reason. */
  blocked?: { reason: string; message: string };
};

export type OrderResult = {
  orderId: string;
  status: string;
  total: number;
  etaMinutes: number;
  paymentMethod: string;
  toolCall?: ToolCall;
};

export type Receipt = {
  month: string;
  mealsCooked: number;
  healthyDays: number;
  daysTracked: number;
  rupeesSaved: number;
  kgFoodSaved: number;
  deliveriesAvoided: number;
  co2SavedKg: number;
  swiggyOrders: number;
  swiggySpend: number;
};

/** Raised for any non-2xx response so screens can show real error copy. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function isValidSession(candidate: unknown): candidate is Session {
  if (!candidate || typeof candidate !== 'object') return false;
  const s = candidate as Partial<Session>;
  return (
    typeof s.accessToken === 'string' &&
    s.accessToken.split('.').length === 3 &&
    typeof s.refreshToken === 'string' &&
    s.refreshToken.length >= 10 &&
    typeof s.email === 'string' &&
    s.email.includes('@') &&
    typeof s.password === 'string'
  );
}

/** True if the JWT `exp` claim is missing or within 30 seconds of expiry. */
function isJwtExpiringSoon(token: string): boolean {
  try {
    const part = token.split('.')[1];
    if (!part) return true;
    const norm = part.replace(/-/g, '+').replace(/_/g, '/');
    const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
    const payload = JSON.parse(atob(norm + pad)) as { exp?: number };
    if (typeof payload.exp !== 'number') return false;
    return payload.exp * 1000 <= Date.now() + 30_000;
  } catch {
    return true;
  }
}

function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isValidSession(parsed)) return parsed;
    localStorage.removeItem(STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

function saveSession(next: Session): void {
  if (!isValidSession(next)) return;
  session = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* private mode — session stays in memory only */
  }
}

function clearSession(): void {
  session = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore storage errors */
  }
}

/** Single shared mutex across bootstrap and 401 recovery so parallel mounts never race. */
let authGate: Promise<Session> | null = null;
let refreshing: Promise<Session | null> | null = null;

async function postAuthJson(
  path: string,
  payload: Record<string, unknown>,
  retriesLeft = 1,
): Promise<{ status: number; ok: boolean; body: Record<string, unknown> }> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (retriesLeft > 0) {
      await new Promise((r) => setTimeout(r, 700));
      return postAuthJson(path, payload, retriesLeft - 1);
    }
    throw err;
  }
  if ((res.status === 502 || res.status === 503 || res.status === 504) && retriesLeft > 0) {
    await new Promise((r) => setTimeout(r, 800));
    return postAuthJson(path, payload, retriesLeft - 1);
  }
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, ok: res.ok, body };
}

function sessionFromAuth(
  body: Record<string, unknown>,
  email: string,
  password: string,
  displayName: string,
): Session | null {
  const candidate: Session = {
    accessToken: String(body.accessToken ?? ''),
    refreshToken: String(body.refreshToken ?? ''),
    email,
    password,
    displayName: typeof (body.user as { displayName?: unknown } | undefined)?.displayName === 'string'
      ? String((body.user as { displayName: string }).displayName)
      : displayName,
  };
  return isValidSession(candidate) ? candidate : null;
}

/** Creates or signs into a stable demo account for this browser under a single mutex. */
async function bootstrapSession(): Promise<Session> {
  if (!authGate) {
    authGate = doBootstrap(loadSession()).finally(() => {
      authGate = null;
    });
  }
  return authGate;
}

async function doBootstrap(hint: Session | null): Promise<Session> {
  if (hint?.email && hint?.password) {
    try {
      const res = await postAuthJson('/auth/login', { email: hint.email, password: hint.password });
      if (res.ok) {
        const next = sessionFromAuth(res.body, hint.email, hint.password, hint.displayName || 'Isha');
        if (next) {
          saveSession(next);
          return next;
        }
      }
    } catch {
      /* fall through to signup */
    }
  }

  const safeName = (hint?.displayName ?? '').trim().length >= 2 ? hint!.displayName.trim().slice(0, 60) : 'Isha';
  const safePass = (hint?.password ?? '').length >= 8 ? hint!.password : 'cookin-demo-2026';
  const preferredEmail = hint?.email?.includes('@') ? hint.email : `demo-${Date.now().toString(36)}@cookin.app`;

  try {
    const signup = await postAuthJson('/auth/signup', {
      email: preferredEmail,
      password: safePass,
      displayName: safeName,
    });
    if (signup.ok) {
      const next = sessionFromAuth(signup.body, preferredEmail, safePass, safeName);
      if (next) {
        saveSession(next);
        return next;
      }
    }
  } catch {
    /* try guaranteed fresh demo account below */
  }

  const freshEmail = `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}@cookin.app`;
  const freshPass = 'cookin-demo-2026';
  const freshSignup = await postAuthJson('/auth/signup', {
    email: freshEmail,
    password: freshPass,
    displayName: safeName,
  });
  if (freshSignup.ok) {
    const next = sessionFromAuth(freshSignup.body, freshEmail, freshPass, safeName);
    if (next) {
      saveSession(next);
      return next;
    }
  }
  const errMsg = typeof freshSignup.body.error === 'string' ? freshSignup.body.error : 'Could not start a session';
  throw new ApiError(freshSignup.status || 503, errMsg);
}

/** Recovers cleanly under the same mutex as `bootstrapSession` when DB resets or tokens expire. */
async function recoverSession(failed: Session, forceFresh = false): Promise<Session> {
  if (!forceFresh) {
    if (session && session.accessToken !== failed.accessToken && !isJwtExpiringSoon(session.accessToken)) {
      return session;
    }
    const stored = loadSession();
    if (stored && stored.accessToken !== failed.accessToken && !isJwtExpiringSoon(stored.accessToken)) {
      session = stored;
      return stored;
    }
  }
  if (!authGate) {
    authGate = (async () => {
      if (!forceFresh && session && session.accessToken !== failed.accessToken && !isJwtExpiringSoon(session.accessToken)) {
        return session;
      }
      const hint = forceFresh ? null : failed;
      clearSession();
      return doBootstrap(hint);
    })().finally(() => {
      authGate = null;
    });
  }
  return authGate;
}

/** Exchanges the refresh token for a new access token cleanly under concurrency. */
async function refresh(current: Session): Promise<Session | null> {
  if (session && session.accessToken !== current.accessToken && !isJwtExpiringSoon(session.accessToken)) {
    return session;
  }
  const stored = loadSession();
  if (stored && stored.accessToken !== current.accessToken && !isJwtExpiringSoon(stored.accessToken)) {
    session = stored;
    return stored;
  }
  if (!refreshing) {
    refreshing = (async () => {
      if (session && session.accessToken !== current.accessToken && !isJwtExpiringSoon(session.accessToken)) {
        return session;
      }
      try {
        const res = await fetch(`${BASE}/auth/refresh`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ refreshToken: current.refreshToken }),
        });
        if (!res.ok) return null;
        const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        const next = sessionFromAuth(body, current.email, current.password, current.displayName);
        if (!next) return null;
        saveSession(next);
        return next;
      } catch {
        return null;
      }
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

/** Resolves the best valid active session, proactively refreshing if expired. */
async function activeSession(): Promise<Session> {
  if (!session || !isValidSession(session)) {
    const stored = loadSession();
    if (stored) session = stored;
  }
  let current = session ?? (await bootstrapSession());
  if (isJwtExpiringSoon(current.accessToken)) {
    current = (await refresh(current)) ?? (await recoverSession(current));
  }
  return current;
}

/** Performs an authenticated request, bootstrapping and refreshing cleanly. */
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const current = await activeSession();
  return requestWith<T>(path, init, current, 0);
}

/** Sends one authenticated request, recovering automatically from DB wipes or token expiry. */
async function requestWith<T>(path: string, init: RequestInit, current: Session, attempt: number): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      ...(init.headers ?? {}),
      authorization: `Bearer ${current.accessToken}`,
    },
  });

  if (res.status === 401 && attempt < 2) {
    if (attempt === 0) {
      const refreshed = await refresh(current);
      if (refreshed) return requestWith<T>(path, init, refreshed, 1);
    }
    const recovered = await recoverSession(current, attempt >= 1);
    return requestWith<T>(path, init, recovered, attempt + 1);
  }

  if (!res.ok) {
    if (res.status === 401) clearSession();
    let message = 'Something went wrong';
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      /* keep the generic message */
    }
    throw new ApiError(res.status, message);
  }
  return (await res.json()) as T;
}

export type ConnectSwiggyMeta = {
  whitelisted: boolean;
  redirectUri?: string;
  buildersAccessUrl?: string;
};

/**
 * Opens Swiggy's approval page and resolves true once the server reports a session.
 * Never blocks navigation to mcp.swiggy.com; also passes allowlist metadata so
 * screens can display helpful Builders Club / localhost guidance if Swiggy rejects.
 */
export async function connectSwiggyFlow(
  onUrl?: (url: string, popupOpened: boolean, meta?: ConnectSwiggyMeta) => void,
): Promise<boolean> {
  const popup = typeof window !== 'undefined' ? window.open('about:blank', '_blank') : null;
  let info: { url: string; redirectUri?: string; whitelisted?: boolean; buildersAccessUrl?: string };
  try {
    info = await api.connectSwiggy();
  } catch (err) {
    if (popup && !popup.closed) popup.close();
    throw err;
  }

  let popupOpened = false;
  if (popup && !popup.closed) {
    try {
      popup.opener = null;
      popup.location.href = info.url;
      popup.focus();
      popupOpened = true;
    } catch {
      /* fall through to direct open / inline fallback link */
    }
  }
  if (!popupOpened && typeof window !== 'undefined') {
    popupOpened = Boolean(window.open(info.url, '_blank', 'noopener'));
  }
  onUrl?.(info.url, popupOpened, {
    whitelisted: info.whitelisted !== false,
    redirectUri: info.redirectUri,
    buildersAccessUrl: info.buildersAccessUrl,
  });

  for (let attempt = 0; attempt < 60; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const swiggySession = await api.swiggySession();
    if (swiggySession.connected) return true;
  }
  return false;
}

export const api = {
  /** Creates a real account, stores its session and returns the public user. */
  signup: async (input: { email: string; password: string; displayName: string }) => {
    const res = await fetch(`${BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
    const body = (await res.json().catch(() => ({}))) as {
      error?: string;
      accessToken?: string;
      refreshToken?: string;
      user?: { displayName: string };
    };
    if (!res.ok || !body.accessToken || !body.refreshToken) {
      throw new ApiError(res.status, body.error ?? 'Could not create the account');
    }
    saveSession({
      accessToken: body.accessToken,
      refreshToken: body.refreshToken,
      email: input.email.toLowerCase(),
      password: input.password,
      displayName: body.user?.displayName ?? input.displayName,
    });
    return body.user ?? { displayName: input.displayName };
  },

  /** Signs into an existing account and stores its session. */
  login: async (input: { email: string; password: string }) => {
    const res = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
    const body = (await res.json().catch(() => ({}))) as {
      error?: string;
      accessToken?: string;
      refreshToken?: string;
      user?: { displayName: string };
    };
    if (!res.ok || !body.accessToken || !body.refreshToken) {
      throw new ApiError(res.status, body.error ?? 'Email or password is incorrect');
    }
    saveSession({
      accessToken: body.accessToken,
      refreshToken: body.refreshToken,
      email: input.email.toLowerCase(),
      password: input.password,
      displayName: body.user?.displayName ?? 'Student',
    });
    return body.user ?? { displayName: 'Student' };
  },

  /** Revokes the refresh tokens for the current account (best effort). */
  logout: async () => {
    try {
      await request('/auth/logout', { method: 'POST', body: '{}' });
    } catch {
      /* signing out locally still ends the session on this device */
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore storage errors */
    }
    session = null;
  },

  /** Permanently deletes the account and all of its data. */
  deleteAccount: async () => {
    const res = await request<{ deleted: boolean }>('/auth/me', { method: 'DELETE' });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore storage errors */
    }
    session = null;
    return res;
  },

  /** Adds one manual pantry item on the server. */
  addStockItem: (input: { name: string; quantity: string; category: string }) =>
    request<{ item: StockItem }>('/stock/items', { method: 'POST', body: JSON.stringify(input) }),

  /** Updates one pantry item's availability or quantity on the server. */
  patchStockItem: (id: string, patch: { status?: 'available' | 'to_buy'; quantity?: string }) =>
    request<{ ok: true }>('/stock/items', { method: 'PATCH', body: JSON.stringify({ id, ...patch }) }),

  /** Reports provider and MCP capability status. */
  health: () =>
    fetch(`${BASE}/health`).then(
      (r) => r.json() as Promise<{ ai: string; openrouterConfigured?: boolean; swiggy: string; recipes: number }>,
    ),

  /** Lists the signed-in user's stock. */
  stock: () => request<{ items: StockItem[]; available: number }>('/stock'),

  /** Sends a fridge photo for real vision recognition. */
  scan: (imageBase64: string, mimeType: string) =>
    request<ScanResult>('/stock/scan', {
      method: 'POST',
      body: JSON.stringify({ imageBase64, mimeType }),
    }),

  /** Fills the pantry from the user's Instamart order history via MCP. */
  importPantry: () =>
    request<{ added: number; ordersScanned: number; toolCall: ToolCall }>('/agent/pantry-import', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  /** The cook-or-order verdict plus its priced basket and tool calls. */
  decide: (input: {
    dish: string;
    ingredients: string[];
    pantry?: { name: string; quantity?: string }[];
    preferPantry?: boolean;
    cookMinutes: number;
    minutesAvailable: number;
    budgetRupees: number;
    autoCart?: boolean;
  }) =>
    request<AgentResult>('/agent/decide', { method: 'POST', body: JSON.stringify(input) }),

  /** Persists a logged meal so the monthly receipt and streak stay real. */
  logMeal: (mealsLogged: number, caloriesConsumed = 350, date?: string) =>
    request<{ ok: true; date: string; mealsLogged: number; healthy: boolean }>('/logs', {
      method: 'POST',
      body: JSON.stringify({ mealsLogged, caloriesConsumed, ...(date ? { date } : {}) }),
    }),

  /** Reads persisted daily activity logs and current streak. */
  logs: (limit = 90) =>
    request<{
      logs: { date: string; mealsLogged: number; caloriesConsumed: number; healthy: boolean }[];
      streak: number;
    }>(`/logs?limit=${limit}`),

  /** Reads the current MCP cart and bill. */
  cart: () => request<CartBill>('/swiggy/cart'),

  /** Adds skus to the MCP cart. */
  addToCart: (items: { skuId: string; spinId?: string; qty: number }[]) =>
    request<CartBill>('/swiggy/cart', { method: 'POST', body: JSON.stringify({ items }) }),

  /** Resolves plain ingredient names (e.g. Shop list) into live Instamart SKUs and updates cart. */
  bulkAddToCart: (items: { name: string; quantity?: string }[]) =>
    request<{ added: number; toolCalls: ToolCall[] }>('/swiggy/bulk-cart', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),

  /** Places the Instamart order. */
  checkout: () =>
    request<OrderResult>('/swiggy/checkout', { method: 'POST', body: JSON.stringify({}) }),

  /** Searches Swiggy Food restaurants via MCP. */
  restaurants: (query: string) =>
    request<{ restaurants?: unknown[]; items?: unknown[]; toolCall?: ToolCall }>('/swiggy/restaurants', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  /** Searches Swiggy Dineout venues via MCP. */
  dineout: (query: string) =>
    request<{ restaurants?: unknown[]; items?: unknown[]; toolCall?: ToolCall }>('/swiggy/dineout', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  /** Searches Swiggy Scenes experiences via MCP. */
  scenes: (query: string) =>
    request<{ scenes?: unknown[]; events?: unknown[]; items?: unknown[]; toolCall?: ToolCall }>('/swiggy/scenes', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  /** Lists all 4 Builders Club Swiggy MCP servers and discovered live tools. */
  swiggyEcosystem: () =>
    request<{
      connected: boolean;
      totalAdvertisedTools: number;
      servers: {
        domain: 'food' | 'instamart' | 'dineout' | 'scenes';
        label: string;
        endpoint: string;
        advertisedTools: number;
        status: 'live' | 'disconnected' | 'error';
        discoveredTools: string[];
      }[];
    }>('/swiggy/ecosystem'),

  /** Reads sanitized live MCP trace entries. */
  swiggyTrace: () =>
    request<{
      status: SwiggySession;
      trace: { at: string; domain: string; method: string; tool: string; latencyMs: number; summary: string }[];
    }>('/swiggy/trace'),

  /** Places a food delivery order through the Food MCP server. */
  orderFood: (input: { dishName: string; price: number; restaurantName: string }) =>
    request<OrderResult>('/swiggy/order-food', { method: 'POST', body: JSON.stringify(input) }),

  /** Reads the monthly savings receipt. */
  receipt: () => request<Receipt>('/agent/receipt'),

  /** Lists the persisted shopping list from SQLite. */
  shopping: () =>
    request<{
      items: { id: string; name: string; quantity: string; addedFrom: string; purchased: boolean }[];
    }>('/shopping'),

  /** Adds missing or manual items to the server shopping list. */
  addShoppingItems: (items: { name: string; quantity?: string; addedFrom?: string }[]) =>
    request<{
      items: { id: string; name: string; quantity: string; addedFrom: string; purchased: boolean }[];
    }>('/shopping/items', { method: 'POST', body: JSON.stringify({ items }) }),

  /** Updates purchased state on a persisted shopping item. */
  patchShoppingItem: (id: string, purchased: boolean) =>
    request<{ ok: true }>(`/shopping/items/${id}`, { method: 'PATCH', body: JSON.stringify({ purchased }) }),

  /** Marks all server shopping-list items purchased. */
  markAllShoppingPurchased: () => request<{ ok: true }>('/shopping/mark-all', { method: 'POST', body: '{}' }),

  /** Removes purchased items from the server shopping list. */
  clearPurchasedShopping: () => request<{ ok: true }>('/shopping/purchased', { method: 'DELETE' }),

  /** Removes one shopping item by id. */
  removeShoppingItem: (id: string) => request<{ ok: true }>(`/shopping/items/${id}`, { method: 'DELETE' }),

  /** Lists the user's persisted meal-plan entries. */
  plan: () =>
    request<{
      entries: { id: string; recipe_id: string; scheduled_date: string; meal_slot: string; status: string }[];
    }>('/plan'),

  /** Persists a newly scheduled meal-plan entry. */
  addPlanEntry: (input: {
    recipeId: string;
    scheduledDate: string;
    mealSlot: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  }) =>
    request<{
      entry: { id: string; recipeId: string; scheduledDate: string; mealSlot: string; status: string };
    }>('/plan/entries', { method: 'POST', body: JSON.stringify(input) }),

  /** Updates a persisted meal-plan entry status. */
  patchPlanEntry: (id: string, status: 'pending' | 'in_progress' | 'completed' | 'skipped') =>
    request<{ ok: true }>('/plan/entries', { method: 'PATCH', body: JSON.stringify({ id, status }) }),

  /** Starts the Swiggy OAuth handshake and returns the approval URL. */
  connectSwiggy: () =>
    request<{ url: string; redirectUri?: string; whitelisted?: boolean; buildersAccessUrl?: string }>(
      '/swiggy/connect',
      { method: 'POST', body: '{}' },
    ),

  /** Reads whether this user has a live Swiggy session. */
  swiggySession: () => request<SwiggySession>('/swiggy/session'),

  /** Revokes the stored Swiggy session. */
  disconnectSwiggy: () => request<{ connected: boolean }>('/swiggy/session', { method: 'DELETE' }),
};
