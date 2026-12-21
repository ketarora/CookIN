import { INITIAL_PLAN, INITIAL_PURCHASES, INITIAL_STOCK } from './data';
import {
  SCENE_KEYS,
  type CartContext,
  type MealSlot,
  type PlanEntry,
  type Scene,
  type ShopItem,
  type StockItem,
  type Toast,
} from './types';

/** Reads `#scene` from the URL so any screen can be opened directly. */
export function readRoute(): Scene | null {
  const hash = window.location.hash.replace(/^#/, '');
  return (SCENE_KEYS as readonly string[]).includes(hash) ? (hash as Scene) : null;
}

/** Sensible parent screen when a user opens a page directly or refreshes with an empty stack. */
export function fallbackParent(route: Scene): Scene {
  switch (route) {
    case 'splash':
    case 'home':
      return 'home';
    case 'carousel':
    case 'login':
    case 'signup':
      return 'splash';
    case 'communities':
      return 'carousel';
    case 'planPick':
      return 'communities';
    case 'article':
      return 'articles';
    case 'fork':
    case 'cook':
      return 'recipe';
    case 'cart':
      return 'fork';
    case 'cooked':
      return 'home';
    case 'monthly':
      return 'track';
    case 'receipt':
      return 'monthly';
    default:
      return 'home';
  }
}

export function dateOffsetISO(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function slotToServer(slot: MealSlot): 'breakfast' | 'lunch' | 'dinner' | 'snack' {
  return slot === 'Snacks' ? 'snack' : (slot.toLowerCase() as 'breakfast' | 'lunch' | 'dinner');
}

export function slotFromServer(slot: string): MealSlot {
  if (slot === 'breakfast') return 'Breakfast';
  if (slot === 'lunch') return 'Lunch';
  if (slot === 'snack' || slot === 'snacks') return 'Snacks';
  return 'Dinner';
}

export function statusFromServer(status: string): PlanEntry['status'] {
  if (status === 'completed') return 'done';
  if (status === 'in_progress') return 'scheduled';
  return 'pending';
}

export type State = {
  route: Scene;
  stack: Scene[];
  signedIn: boolean;
  userName: string;
  communities: string[];
  activePlan: string;
  stock: StockItem[];
  shopping: ShopItem[];
  plan: PlanEntry[];
  activeRecipeId: string;
  activeArticleId: string;
  cookStep: number;
  likes: Record<string, boolean>;
  loggedMeals: number;
  searchQuery: string;
  cartContext: CartContext | null;
  toast: Toast | null;
  scanned: boolean;
};

export type Action =
  | { type: 'navigate'; scene: Scene }
  | { type: 'replace'; scene: Scene }
  | { type: 'back' }
  | { type: 'signIn'; name?: string }
  | { type: 'signOut' }
  | { type: 'setCommunities'; ids: string[] }
  | { type: 'setPlan'; id: string }
  | { type: 'setSearchQuery'; query: string }
  | { type: 'openCart'; ctx: CartContext }
  | { type: 'toggleStock'; id: string }
  | { type: 'hydrateStock'; items: StockItem[] }
  | { type: 'hydrateShopping'; items: ShopItem[] }
  | { type: 'syncShoppingServerIds'; items: ShopItem[] }
  | { type: 'hydratePlan'; entries: PlanEntry[] }
  | { type: 'syncPlanServerId'; day: 'today' | 'tomorrow'; slot: MealSlot; recipeId: string; serverId: string }
  | { type: 'applyScan'; detected?: { name: string; quantity: string; category: string; confidence: number | null }[] }
  | { type: 'clearStock' }
  | { type: 'addToShopping'; names: string[] }
  | { type: 'addShopItem'; name: string; quantity?: string }
  | { type: 'togglePurchased'; id: string }
  | { type: 'markAllPurchased' }
  | { type: 'clearPurchased' }
  | { type: 'removeShopItem'; id: string }
  | { type: 'schedule'; recipeId: string; day: 'today' | 'tomorrow'; slot: MealSlot }
  | { type: 'openRecipe'; id: string }
  | { type: 'openArticle'; id: string }
  | { type: 'startCooking'; id: string }
  | { type: 'setStep'; step: number }
  | { type: 'finishCooking' }
  | { type: 'logMeal'; count?: number }
  | { type: 'like'; id: string; liked: boolean }
  | { type: 'toast'; message: string; tone?: 'success' | 'info' }
  | { type: 'clearToast' };

export const initialState: State = {
  route: readRoute() ?? 'splash',
  stack: [],
  signedIn: false,
  userName: 'Isha',
  communities: ['everyday', 'salad'],
  activePlan: 'balanced-7',
  stock: INITIAL_STOCK,
  shopping: INITIAL_PURCHASES,
  plan: INITIAL_PLAN,
  activeRecipeId: 'beetroot-tikki',
  activeArticleId: 'what-makes-a-diet-healthy',
  cookStep: 8,
  likes: { 'beetroot-tikki': true },
  loggedMeals: 3,
  searchQuery: '',
  cartContext: null,
  toast: null,
  scanned: false,
};

/** Pure reducer for the prototype's app state. */
export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'navigate':
      if (action.scene === state.route) return state;
      return { ...state, route: action.scene, stack: [...state.stack, state.route] };
    case 'replace':
      return { ...state, route: action.scene };
    case 'back': {
      if (state.stack.length > 0) {
        const prev = state.stack[state.stack.length - 1];
        return {
          ...state,
          route: prev === state.route ? fallbackParent(state.route) : prev,
          stack: state.stack.slice(0, -1),
        };
      }
      const fallback = fallbackParent(state.route);
      if (fallback === state.route) return state;
      return { ...state, route: fallback, stack: [] };
    }
    case 'signIn':
      return {
        ...state,
        signedIn: true,
        userName: action.name || state.userName,
        route: 'home',
        stack: [],
      };
    case 'signOut':
      return { ...state, signedIn: false, route: 'splash', stack: [] };
    case 'setCommunities':
      return { ...state, communities: action.ids };
    case 'setPlan':
      return { ...state, activePlan: action.id };
    case 'setSearchQuery':
      return { ...state, searchQuery: action.query };
    case 'openCart':
      return {
        ...state,
        cartContext: action.ctx,
        route: 'cart',
        stack: state.route === 'cart' ? state.stack : [...state.stack, state.route],
      };
    case 'toggleStock':
      return {
        ...state,
        stock: state.stock.map((item) =>
          item.id === action.id ? { ...item, available: !item.available } : item,
        ),
      };
    case 'hydrateStock':
      return { ...state, stock: action.items };
    case 'hydrateShopping':
      return { ...state, shopping: action.items };
    case 'syncShoppingServerIds': {
      const byName = new Map(action.items.map((item) => [item.name.toLowerCase(), item.id]));
      return {
        ...state,
        shopping: state.shopping.map((item) => {
          const serverId = byName.get(item.name.toLowerCase());
          return serverId ? { ...item, id: serverId } : item;
        }),
      };
    }
    case 'hydratePlan':
      return { ...state, plan: action.entries };
    case 'syncPlanServerId':
      return {
        ...state,
        plan: state.plan.map((entry) =>
          entry.day === action.day && entry.slot === action.slot && entry.recipeId === action.recipeId
            ? { ...entry, id: action.serverId }
            : entry,
        ),
      };
    case 'applyScan': {
      if (action.detected && action.detected.length > 0) {
        const merged = [...state.stock];
        for (const d of action.detected) {
          const idx = merged.findIndex((s) => s.name.toLowerCase() === d.name.toLowerCase());
          // Matches the server: detections below 55% confidence stay unchecked.
          const available = d.confidence === null || d.confidence >= 0.55;
          if (idx >= 0) {
            merged[idx] = { ...merged[idx], quantity: d.quantity || merged[idx].quantity, available };
          } else {
            merged.push({
              id: `scan-${Date.now()}-${merged.length}`,
              name: d.name,
              quantity: d.quantity || '1',
              category: d.category || 'Other',
              available,
            });
          }
        }
        return {
          ...state,
          scanned: true,
          stock: merged,
          toast: { id: Date.now(), message: `${action.detected.length} ingredients scanned from photo`, tone: 'success' },
        };
      }
      return {
        ...state,
        scanned: true,
        stock: state.stock.map((item) => ({ ...item, available: true })),
        toast: { id: Date.now(), message: '14 ingredients found in your fridge', tone: 'success' },
      };
    }
    case 'clearStock':
      return { ...state, stock: [] };
    case 'addToShopping': {
      const additions = action.names
        .filter((name) => !state.shopping.some((item) => item.name.toLowerCase() === name.toLowerCase()))
        .map((name, index) => ({
          id: `shop-${Date.now()}-${index}`,
          name,
          quantity: '1 pack',
          purchased: false,
        }));
      if (additions.length === 0) {
        return { ...state, toast: { id: Date.now(), message: 'Already in your shop list', tone: 'info' } };
      }
      return {
        ...state,
        shopping: [...state.shopping, ...additions],
        toast: { id: Date.now(), message: `Added ${additions.length} to your shop list`, tone: 'success' },
      };
    }
    case 'addShopItem': {
      const trimmed = action.name.trim();
      if (!trimmed) return state;
      if (state.shopping.some((item) => item.name.toLowerCase() === trimmed.toLowerCase())) {
        return { ...state, toast: { id: Date.now(), message: `${trimmed} is already in your shop list`, tone: 'info' } };
      }
      return {
        ...state,
        shopping: [
          {
            id: `shop-${Date.now()}`,
            name: trimmed,
            quantity: action.quantity?.trim() || '1 pack',
            purchased: false,
          },
          ...state.shopping,
        ],
        toast: { id: Date.now(), message: `Added ${trimmed}`, tone: 'success' },
      };
    }
    case 'togglePurchased':
      return {
        ...state,
        shopping: state.shopping.map((item) =>
          item.id === action.id ? { ...item, purchased: !item.purchased } : item,
        ),
      };
    case 'markAllPurchased':
      return {
        ...state,
        shopping: state.shopping.map((item) => ({ ...item, purchased: true })),
        toast: { id: Date.now(), message: 'All items moved to basket', tone: 'success' },
      };
    case 'clearPurchased':
      return {
        ...state,
        shopping: state.shopping.filter((item) => !item.purchased),
        toast: { id: Date.now(), message: 'Cleared bought items', tone: 'info' },
      };
    case 'removeShopItem':
      return {
        ...state,
        shopping: state.shopping.filter((item) => item.id !== action.id),
      };
    case 'schedule': {
      const entry: PlanEntry = {
        id: `p-${Date.now()}`,
        day: action.day,
        slot: action.slot,
        recipeId: action.recipeId,
        status: 'scheduled',
        time: action.slot === 'Snacks' ? '5 pm' : undefined,
      };
      return {
        ...state,
        plan: [...state.plan.filter((item) => !(item.day === action.day && item.slot === action.slot)), entry],
        toast: { id: Date.now(), message: `Scheduled for ${action.slot.toLowerCase()}`, tone: 'success' },
      };
    }
    case 'openRecipe':
      return { ...state, activeRecipeId: action.id, route: 'recipe', stack: [...state.stack, state.route] };
    case 'openArticle':
      return { ...state, activeArticleId: action.id, route: 'article', stack: [...state.stack, state.route] };
    case 'startCooking':
      return {
        ...state,
        activeRecipeId: action.id,
        cookStep: 1,
        route: 'cook',
        stack: [...state.stack, state.route],
      };
    case 'setStep':
      return { ...state, cookStep: action.step };
    case 'finishCooking':
      return { ...state, route: 'cooked', stack: [...state.stack, state.route] };
    case 'logMeal': {
      const next = action.count !== undefined ? action.count : Math.min(4, state.loggedMeals + 1);
      return {
        ...state,
        loggedMeals: next,
        toast: { id: Date.now(), message: `Logged ${next}/4 meals today`, tone: 'success' },
      };
    }
    case 'like':
      return { ...state, likes: { ...state.likes, [action.id]: action.liked } };
    case 'toast':
      return { ...state, toast: { id: Date.now(), message: action.message, tone: action.tone ?? 'info' } };
    case 'clearToast':
      return { ...state, toast: null };
    default:
      return state;
  }
}

