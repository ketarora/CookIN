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
import { api } from './api';
import {
  dateOffsetISO,
  initialState,
  readRoute,
  reducer,
  slotFromServer,
  slotToServer,
  statusFromServer,
  type State,
} from './storeReducer';
import type { CartContext, MealSlot, PlanEntry, Scene } from './types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHOP_EMPTY_FLAG = 'cookin_shop_empty_ok';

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

function markShopEmptyAllowed() {
  try {
    window.localStorage.setItem(SHOP_EMPTY_FLAG, '1');
  } catch {
    /* ignore storage errors in private frames */
  }
}

function isShopEmptyAllowed(): boolean {
  try {
    return window.localStorage.getItem(SHOP_EMPTY_FLAG) === '1';
  } catch {
    return false;
  }
}

/** Provides the prototype store to the whole screen tree. */
export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const go = useCallback((scene: Scene) => dispatch({ type: 'navigate', scene }), []);
  const back = useCallback(() => dispatch({ type: 'back' }), []);
  const hydrated = useRef(false);

  // Server SQLite is the source of truth once signed in; starter demo rows are
  // seeded once per fresh account so ticks, shop items, and schedules survive reload.
  useEffect(() => {
    if (!state.signedIn) {
      hydrated.current = false;
      return;
    }
    if (hydrated.current) return;
    hydrated.current = true;

    void (async () => {
      try {
        let stockRes = await api.stock();
        if (stockRes.items.length === 0) {
          for (const item of initialState.stock) {
            await api.addStockItem({ name: item.name, quantity: item.quantity, category: item.category }).catch(() => undefined);
          }
          stockRes = await api.stock();
        }
        if (stockRes.items.length > 0) {
          dispatch({
            type: 'hydrateStock',
            items: stockRes.items.map((i) => ({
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

      try {
        let shopRes = await api.shopping();
        if (shopRes.items.length === 0 && !isShopEmptyAllowed() && initialState.shopping.length > 0) {
          await api
            .addShoppingItems(
              initialState.shopping.map((item) => ({ name: item.name, quantity: item.quantity, addedFrom: 'starter' })),
            )
            .catch(() => undefined);
          shopRes = await api.shopping();
        }
        if (shopRes.items.length > 0 || isShopEmptyAllowed()) {
          dispatch({
            type: 'hydrateShopping',
            items: shopRes.items.map((i) => ({
              id: i.id,
              name: i.name,
              quantity: i.quantity,
              purchased: i.purchased,
            })),
          });
        }
      } catch {
        /* offline: keep local shopping list */
      }

      try {
        const todayStr = dateOffsetISO(0);
        const tomorrowStr = dateOffsetISO(1);
        let planRes = await api.plan();
        let relevant = planRes.entries.filter((e) => e.scheduled_date === todayStr || e.scheduled_date === tomorrowStr);
        if (relevant.length === 0) {
          for (const entry of initialState.plan) {
            const created = await api
              .addPlanEntry({
                recipeId: entry.recipeId,
                scheduledDate: entry.day === 'today' ? todayStr : tomorrowStr,
                mealSlot: slotToServer(entry.slot),
              })
              .catch(() => null);
            if (created && entry.status !== 'pending') {
              await api
                .patchPlanEntry(created.entry.id, entry.status === 'done' ? 'completed' : 'in_progress')
                .catch(() => undefined);
            }
          }
          planRes = await api.plan();
          relevant = planRes.entries.filter((e) => e.scheduled_date === todayStr || e.scheduled_date === tomorrowStr);
        }
        if (relevant.length > 0) {
          const deduped = new Map<string, PlanEntry>();
          for (const row of relevant) {
            const day = row.scheduled_date === todayStr ? 'today' : 'tomorrow';
            const slot = slotFromServer(row.meal_slot);
            deduped.set(`${day}:${slot}`, {
              id: row.id,
              day,
              slot,
              recipeId: row.recipe_id,
              status: statusFromServer(row.status),
              time: slot === 'Snacks' ? '5 pm' : undefined,
            });
          }
          dispatch({ type: 'hydratePlan', entries: Array.from(deduped.values()) });
        }
      } catch {
        /* offline: keep local meal plan */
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
        if (item && UUID_RE.test(id)) {
          void api.patchStockItem(id, { status: item.available ? 'to_buy' : 'available' }).catch(() => {
            dispatch({ type: 'toast', message: 'Saved on this device only — API unreachable', tone: 'info' });
          });
        }
      },
      applyScan: (detected) => dispatch({ type: 'applyScan', detected }),
      clearStock: () => dispatch({ type: 'clearStock' }),
      addToShopping: (names: string[]) => {
        const fresh = names.filter(
          (name) => !state.shopping.some((item) => item.name.toLowerCase() === name.toLowerCase()),
        );
        dispatch({ type: 'addToShopping', names });
        if (state.signedIn && fresh.length > 0) {
          void api
            .addShoppingItems(fresh.map((name) => ({ name, quantity: '1 pack', addedFrom: 'recipe' })))
            .then((res) => {
              if (res.items.length > 0) {
                dispatch({
                  type: 'syncShoppingServerIds',
                  items: res.items.map((i) => ({ id: i.id, name: i.name, quantity: i.quantity, purchased: i.purchased })),
                });
              }
            })
            .catch(() => undefined);
        }
      },
      addShopItem: (name: string, quantity?: string) => {
        const trimmed = name.trim();
        const exists = state.shopping.some((item) => item.name.toLowerCase() === trimmed.toLowerCase());
        dispatch({ type: 'addShopItem', name, quantity });
        if (state.signedIn && trimmed && !exists) {
          void api
            .addShoppingItems([{ name: trimmed, quantity: quantity?.trim() || '1 pack', addedFrom: 'manual' }])
            .then((res) => {
              if (res.items.length > 0) {
                dispatch({
                  type: 'syncShoppingServerIds',
                  items: res.items.map((i) => ({ id: i.id, name: i.name, quantity: i.quantity, purchased: i.purchased })),
                });
              }
            })
            .catch(() => undefined);
        }
      },
      togglePurchased: (id: string) => {
        const item = state.shopping.find((i) => i.id === id);
        dispatch({ type: 'togglePurchased', id });
        if (state.signedIn && item && UUID_RE.test(id)) {
          void api.patchShoppingItem(id, !item.purchased).catch(() => undefined);
        }
      },
      markAllPurchased: () => {
        dispatch({ type: 'markAllPurchased' });
        if (state.signedIn) void api.markAllShoppingPurchased().catch(() => undefined);
      },
      clearPurchased: () => {
        markShopEmptyAllowed();
        dispatch({ type: 'clearPurchased' });
        if (state.signedIn) void api.clearPurchasedShopping().catch(() => undefined);
      },
      removeShopItem: (id: string) => {
        markShopEmptyAllowed();
        dispatch({ type: 'removeShopItem', id });
        if (state.signedIn && UUID_RE.test(id)) void api.removeShoppingItem(id).catch(() => undefined);
      },
      schedule: (recipeId, day, slot) => {
        dispatch({ type: 'schedule', recipeId, day, slot });
        if (state.signedIn) {
          void api
            .addPlanEntry({
              recipeId,
              scheduledDate: dateOffsetISO(day === 'today' ? 0 : 1),
              mealSlot: slotToServer(slot),
            })
            .then((res) => {
              const serverId = res.entry.id;
              dispatch({ type: 'syncPlanServerId', day, slot, recipeId, serverId });
              void api.patchPlanEntry(serverId, 'in_progress').catch(() => undefined);
            })
            .catch(() => undefined);
        }
      },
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
