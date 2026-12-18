import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import { INITIAL_PLAN, INITIAL_PURCHASES, INITIAL_STOCK } from './data';
import { api } from './api';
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
function readRoute(): Scene | null {
  const hash = window.location.hash.replace(/^#/, '');
  return (SCENE_KEYS as readonly string[]).includes(hash) ? (hash as Scene) : null;
}

/** Sensible parent screen when a user opens a page directly or refreshes with an empty stack. */
function fallbackParent(route: Scene): Scene {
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

type State = {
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

type Action =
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

const initialState: State = {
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

/** Pure reducer for the prototype's in-memory app state. */
function reducer(state: State, action: Action): State {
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

type AppContextValue = {
  state: State;
  go: (scene: Scene) => void;
  back: () => void;
  signIn: (name?: string) => void;
  signOut: () => void;
  setCommunities: (ids: string[]) => void;
  setPlan: (id: string) => void;
  setSearchQuery: (query: string) => void;
  openCart: (ctx: CartContext) => void;
  toggleStock: (id: string) => void;
  applyScan: (detected?: { name: string; quantity: string; category: string; confidence: number | null }[]) => void;
  clearStock: () => void;
  addToShopping: (names: string[]) => void;
  addShopItem: (name: string, quantity?: string) => void;
  togglePurchased: (id: string) => void;
  markAllPurchased: () => void;
  clearPurchased: () => void;
  removeShopItem: (id: string) => void;
  schedule: (recipeId: string, day: 'today' | 'tomorrow', slot: MealSlot) => void;
  openRecipe: (id: string) => void;
  openArticle: (id: string) => void;
  startCooking: (id: string) => void;
  setStep: (step: number) => void;
  finishCooking: () => void;
  logMeal: (count?: number) => void;
  like: (id: string, liked: boolean) => void;
  notify: (message: string, tone?: 'success' | 'info') => void;
  clearToast: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

/** Provides the prototype store to the whole screen tree. */
export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const go = useCallback((scene: Scene) => dispatch({ type: 'navigate', scene }), []);
  const back = useCallback(() => dispatch({ type: 'back' }), []);
  const hydrated = useRef(false);

  // The server pantry is the source of truth once signed in. A fresh demo
  // account mirrors the starter pantry up so ticks and scans persist.
  useEffect(() => {
    if (!state.signedIn) {
      hydrated.current = false;
      return;
    }
    if (hydrated.current) return;
    hydrated.current = true;
    void (async () => {
      try {
        let res = await api.stock();
        if (res.items.length === 0) {
          for (const item of initialState.stock) {
            await api.addStockItem({ name: item.name, quantity: item.quantity, category: item.category }).catch(() => undefined);
          }
          res = await api.stock();
        }
        if (res.items.length > 0) {
          dispatch({
            type: 'hydrateStock',
            items: res.items.map((i) => ({
              id: i.id,
              name: i.name,
              quantity: i.quantity,
              category: i.category,
              available: i.status === 'available',
            })),
          });
        }
      } catch {
        /* offline: keep the local starter pantry */
      }
    })();
  }, [state.signedIn]);

  useEffect(() => {
    const onHashChange = () => {
      const next = readRoute();
      if (next && next !== state.route) dispatch({ type: 'replace', scene: next });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [state.route]);

  useEffect(() => {
    if (window.location.hash.replace(/^#/, '') !== state.route) {
      window.history.pushState(null, '', `#${state.route}`);
    }
  }, [state.route]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      go,
      back,
      signIn: (name?: string) => dispatch({ type: 'signIn', name }),
      signOut: () => dispatch({ type: 'signOut' }),
      setCommunities: (ids: string[]) => dispatch({ type: 'setCommunities', ids }),
      setPlan: (id: string) => dispatch({ type: 'setPlan', id }),
      setSearchQuery: (query: string) => dispatch({ type: 'setSearchQuery', query }),
      openCart: (ctx: CartContext) => dispatch({ type: 'openCart', ctx }),
      toggleStock: (id: string) => {
        const item = state.stock.find((i) => i.id === id);
        dispatch({ type: 'toggleStock', id });
        // Server ids are UUIDs; local starter ids are not persisted until hydration.
        if (item && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
          void api.patchStockItem(id, { status: item.available ? 'to_buy' : 'available' }).catch(() => {
            dispatch({ type: 'toast', message: 'Saved on this device only — API unreachable', tone: 'info' });
          });
        }
      },
      applyScan: (detected) => dispatch({ type: 'applyScan', detected }),
      clearStock: () => dispatch({ type: 'clearStock' }),
      addToShopping: (names: string[]) => dispatch({ type: 'addToShopping', names }),
      addShopItem: (name: string, quantity?: string) => dispatch({ type: 'addShopItem', name, quantity }),
      togglePurchased: (id: string) => dispatch({ type: 'togglePurchased', id }),
      markAllPurchased: () => dispatch({ type: 'markAllPurchased' }),
      clearPurchased: () => dispatch({ type: 'clearPurchased' }),
      removeShopItem: (id: string) => dispatch({ type: 'removeShopItem', id }),
      schedule: (recipeId, day, slot) => dispatch({ type: 'schedule', recipeId, day, slot }),
      openRecipe: (id: string) => dispatch({ type: 'openRecipe', id }),
      openArticle: (id: string) => dispatch({ type: 'openArticle', id }),
      startCooking: (id: string) => dispatch({ type: 'startCooking', id }),
      setStep: (step: number) => dispatch({ type: 'setStep', step }),
      finishCooking: () => dispatch({ type: 'finishCooking' }),
      logMeal: (count?: number) => {
        const nextCount = count !== undefined ? count : Math.min(4, state.loggedMeals + 1);
        dispatch({ type: 'logMeal', count: nextCount });
        void api.logMeal(nextCount, nextCount * 380).catch(() => {
          dispatch({ type: 'toast', message: 'Logged on this device only — API unreachable', tone: 'info' });
        });
      },
      like: (id, liked) => dispatch({ type: 'like', id, liked }),
      notify: (message, tone) => dispatch({ type: 'toast', message, tone }),
      clearToast: () => dispatch({ type: 'clearToast' }),
    }),
    [state, go, back],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

/** Read the prototype store; throws when used outside AppProvider. */
export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
