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

  // Server SQLite is the source of truth once signed in. Demo accounts get
  // starter rows at signup, so every device reads the same pantry, lists and plan.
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
        const shopRes = await api.shopping();
        dispatch({
          type: 'hydrateShopping',
          items: shopRes.items.map((i) => ({
            id: i.id,
            name: i.name,
            quantity: i.quantity,
            purchased: i.purchased,
          })),
        });
      } catch {
        /* offline: keep local shopping list */
      }

      try {
        const todayStr = dateOffsetISO(0);
        const tomorrowStr = dateOffsetISO(1);
        const planRes = await api.plan();
        const relevant = planRes.entries.filter(
          (e) => e.scheduled_date === todayStr || e.scheduled_date === tomorrowStr,
        );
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
        const clean = names.map((name) => name.trim()).filter(Boolean);
        const fresh = clean.filter(
          (name, index) =>
            !state.shopping.some((item) => item.name.toLowerCase() === name.toLowerCase()) &&
            clean.findIndex((other) => other.toLowerCase() === name.toLowerCase()) === index,
        );
        if (fresh.length === 0) {
          dispatch({ type: 'toast', message: 'Already in your shop list', tone: 'info' });
          return;
        }
        if (!state.signedIn) {
          dispatch({ type: 'addToShopping', names: fresh });
          return;
        }
        void api
          .addShoppingItems(fresh.map((name) => ({ name, quantity: '1 pack', addedFrom: 'recipe' })))
          .then((res) => {
            if (res.items.length === 0) {
              dispatch({ type: 'toast', message: 'Already in your shop list', tone: 'info' });
              return;
            }
            dispatch({
              type: 'mergeShopping',
              items: res.items.map((i) => ({ id: i.id, name: i.name, quantity: i.quantity, purchased: i.purchased })),
            });
            dispatch({ type: 'toast', message: `Added ${res.items.length} to your shop list`, tone: 'success' });
          })
          .catch(() => {
            dispatch({ type: 'addToShopping', names: fresh });
            dispatch({ type: 'toast', message: 'Saved on this device only — API unreachable', tone: 'info' });
          });
      },
      addShopItem: (name: string, quantity?: string) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const qty = quantity?.trim() || '1 pack';
        if (state.shopping.some((item) => item.name.toLowerCase() === trimmed.toLowerCase())) {
          dispatch({ type: 'toast', message: `${trimmed} is already in your shop list`, tone: 'info' });
          return;
        }
        if (!state.signedIn) {
          dispatch({ type: 'addShopItem', name: trimmed, quantity: qty });
          return;
        }
        void api
          .addShoppingItems([{ name: trimmed, quantity: qty, addedFrom: 'manual' }])
          .then((res) => {
            if (res.items.length === 0) {
              dispatch({ type: 'toast', message: `${trimmed} is already in your shop list`, tone: 'info' });
              return;
            }
            dispatch({
              type: 'mergeShopping',
              items: res.items.map((i) => ({ id: i.id, name: i.name, quantity: i.quantity, purchased: i.purchased })),
            });
            dispatch({ type: 'toast', message: `Added ${trimmed}`, tone: 'success' });
          })
          .catch(() => {
            dispatch({ type: 'addShopItem', name: trimmed, quantity: qty });
            dispatch({ type: 'toast', message: 'Saved on this device only — API unreachable', tone: 'info' });
          });
      },
      togglePurchased: (id: string) => {
        const item = state.shopping.find((i) => i.id === id);
        const previous = state.shopping;
        dispatch({ type: 'togglePurchased', id });
        if (state.signedIn && item && UUID_RE.test(id)) {
          void api.patchShoppingItem(id, !item.purchased).catch(() => {
            dispatch({ type: 'hydrateShopping', items: previous });
            dispatch({ type: 'toast', message: 'Could not save the shop list — try again', tone: 'info' });
          });
        }
      },
      markAllPurchased: () => {
        const previous = state.shopping;
        dispatch({ type: 'markAllPurchased' });
        if (state.signedIn) {
          void api.markAllShoppingPurchased().catch(() => {
            dispatch({ type: 'hydrateShopping', items: previous });
            dispatch({ type: 'toast', message: 'Could not save the shop list — try again', tone: 'info' });
          });
        }
      },
      clearPurchased: () => {
        const previous = state.shopping;
        dispatch({ type: 'clearPurchased' });
        if (state.signedIn) {
          void api.clearPurchasedShopping().catch(() => {
            dispatch({ type: 'hydrateShopping', items: previous });
            dispatch({ type: 'toast', message: 'Could not clear bought items — try again', tone: 'info' });
          });
        }
      },
      removeShopItem: (id: string) => {
        const previous = state.shopping;
        dispatch({ type: 'removeShopItem', id });
        if (state.signedIn && UUID_RE.test(id)) {
          void api.removeShoppingItem(id).catch(() => {
            dispatch({ type: 'hydrateShopping', items: previous });
            dispatch({ type: 'toast', message: 'Could not remove the item — try again', tone: 'info' });
          });
        }
      },
      schedule: (recipeId, day, slot) => {
        dispatch({ type: 'schedule', recipeId, day, slot });
        if (!state.signedIn) return;
        void api
          .addPlanEntry({
            recipeId,
            scheduledDate: dateOffsetISO(day === 'today' ? 0 : 1),
            mealSlot: slotToServer(slot),
          })
          .then((res) => {
            const serverId = res.entry.id;
            dispatch({ type: 'syncPlanServerId', day, slot, recipeId, serverId });
            // 'in_progress' maps to the resume card on the plan screen.
            void api.patchPlanEntry(serverId, 'in_progress').catch(() => undefined);
          })
          .catch(() => {
            dispatch({ type: 'toast', message: 'Saved on this device only — API unreachable', tone: 'info' });
          });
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
