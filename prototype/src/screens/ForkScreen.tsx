import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../app/store';
import { recipeById } from '../app/data';
import { ApiError, api, connectSwiggyFlow, type AgentResult } from '../app/api';
import Btn from '../components/Btn';
import Icon from '../components/Icon';
import TopBar from '../components/TopBar';

type Phase = 'loading' | 'ready' | 'error';

const TIME_OPTIONS = [
  { minutes: 15, label: '15 min' },
  { minutes: 35, label: '35 min' },
  { minutes: 60, label: '60 min' },
];

const BUDGET_OPTIONS = [150, 200, 350];

/**
 * Turns a deck-style ingredient line into a short grocery name the agent can price:
 * drops "OR", parenthetical notes and leading quantities, then caps the length.
 */
function cleanIngredient(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^or\s+/i, '')
    .replace(/^[\d\s½¼¾/.-]+/, '')
    .split(/\s+or\s+/i)
    .pop()!
    .replace(/^[\d\s½¼¾/.-]+/, '')
    .replace(/^(cups?|tablespoons?|teaspoons?|tbsp|tsp|g|kg|ml|cloves?|slices?|inch|large|medium|small|medium-?sized)\b\.?\s*/i, '')
    .replace(/^-\s*/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50);
}

/** De-duplicates ingredient names case-insensitively, preserving order. */
function dedupe(names: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of names) {
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

/**
 * "Tonight's call" — the product's central decision. The agent reads the pantry,
 * prices the gap in grams/packs, and recommends whether to cook or order. Both
 * outcomes route cleanly into Swiggy's Instamart or Food/Dineout checkout flow.
 */
export default function ForkScreen() {
  const { state, back, openCart, notify } = useApp();
  const recipe = recipeById(state.activeRecipeId);

  const [phase, setPhase] = useState<Phase>('loading');
  const [result, setResult] = useState<AgentResult | null>(null);
  const [error, setError] = useState('');
  const [pushingCart, setPushingCart] = useState(false);
  const [pulledFromHistory, setPulledFromHistory] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [minutesAvailable, setMinutesAvailable] = useState(35);
  const [budgetRupees, setBudgetRupees] = useState(200);

  /**
   * Recipe groups such as "Binding Agents (choose one option)" list alternatives,
   * not separate needs — sending all of them made the agent ask for three things
   * when the cook only has to buy one.
   */
  const ingredients = useMemo(() => {
    const picked = recipe.ingredientGroups.flatMap((group) => {
      const oneOf = /choose one|alternativ|optional|either/i.test(group.heading);
      const items = oneOf ? group.items.slice(0, 1) : group.items;
      return items
        .map((item) => cleanIngredient(item))
        .filter((name) => Boolean(name) && !/(your choice|to taste|optional|for garnish|for serving|as needed|for frying|for drizzling)/i.test(name));
    });
    return dedupe(picked);
  }, [recipe]);

  const localPantry = useMemo(
    () => state.stock.filter((item) => item.available).map((item) => ({ name: item.name, quantity: item.quantity })),
    [state.stock],
  );

  const decide = useCallback(
    async (mins = minutesAvailable, budget = budgetRupees) => {
      setPhase('loading');
      setError('');
      try {
        const stock = await api.stock();
        let importedThisCall = false;
        if (stock.items.length === 0) {
          try {
            await api.importPantry();
            importedThisCall = true;
            setPulledFromHistory(true);
          } catch (err) {
            if (!(err instanceof ApiError && err.status === 428)) throw err;
          }
        }
        const next = await api.decide({
          dish: recipe.title,
          ingredients,
          pantry: localPantry,
          preferPantry: !importedThisCall,
          cookMinutes: recipe.cookMinutes + recipe.prepMinutes,
          minutesAvailable: mins,
          budgetRupees: budget,
        });
        setResult(next);
        setPhase('ready');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'The agent could not reach your pantry');
        setPhase('error');
      }
    },
    [recipe.title, recipe.cookMinutes, recipe.prepMinutes, ingredients, localPantry, minutesAvailable, budgetRupees],
  );

  useEffect(() => {
    void decide(minutesAvailable, budgetRupees);
  }, [decide, minutesAvailable, budgetRupees]);

  const connectSwiggy = async () => {
    setConnecting(true);
    try {
      notify('Approve access in the Swiggy tab', 'info');
      const connected = await connectSwiggyFlow((url, popupOpened, meta) => {
        if (meta && !meta.whitelisted) {
          notify('If Swiggy asks to allowlist this URL, test locally on http://127.0.0.1:4321', 'info');
        }
        if (!popupOpened) {
          notify('Allow popups or link Swiggy inside Instamart basket', 'info');
          window.open(url, '_blank', 'noopener');
        }
      });
      if (connected) {
        notify('Swiggy connected', 'success');
        await decide(minutesAvailable, budgetRupees);
      } else {
        notify('Still waiting for Swiggy approval');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not start the Swiggy connection');
    } finally {
      setConnecting(false);
    }
  };

  const missingTotal = useMemo(
    () => (result?.missing ?? []).reduce((sum, g) => sum + (Number.isFinite(g.estPrice) ? g.estPrice : 0), 0),
    [result],
  );
  const displayBasketTotal =
    result && result.basketTotal > 0 ? result.basketTotal : missingTotal;

  /** Sends gap ingredients into Swiggy Instamart CartScreen (live MCP update when connected, or clean gap preview). */
  const goInstamartBasket = async () => {
    if (!result) return;
    setPushingCart(true);
    try {
      let liveBasket = result.basket;
      if (result.swiggyConnected && result.basket.length > 0) {
        try {
          await api.addToCart(result.basket.map((b) => ({ skuId: b.skuId, spinId: b.spinId, qty: b.qty })));
        } catch (err) {
          if (err instanceof ApiError && err.status === 428) {
            liveBasket = [];
            notify('Swiggy session expired — reconnect on the basket screen', 'info');
          } else {
            notify(err instanceof Error ? err.message : 'Showing estimated Instamart basket');
          }
        }
      }
      openCart({
        mode: 'instamart',
        dishTitle: recipe.title,
        missingItems: result.missing,
        liveBasket,
      });
    } finally {
      setPushingCart(false);
    }
  };

  /** Routes cleanly into the Swiggy Food / Dineout chooser — never blindly placing an order on 1 click. */
  const goOrderOnSwiggy = () => {
    openCart({
      mode: 'food',
      dishTitle: recipe.title,
      missingItems: result?.missing ?? [],
      liveBasket: result?.basket ?? [],
    });
  };

  const totalRecipeMins = recipe.prepMinutes + recipe.cookMinutes;
  const matchedCount = Math.max(0, ingredients.length - (result?.missing.length ?? 0));

  return (
    <div className="scene scene--push">
      <div className="statusbar">
        <span>9:41</span>
        <span className="statusbar__right">
          <i className="sig" />
          <i className="wifi" />
          <i className="batt" />
        </span>
      </div>

      <TopBar title="Tonight's call" onBack={back} />

      <div className="body pad agent">
        <div className="agent__dish">
          <img src={recipe.image} alt={recipe.title} className="photo agent__thumb" />
          <div>
            <h2 className="h2">{recipe.title}</h2>
            <p className="micro">{totalRecipeMins} min · {Math.round(recipe.calories)} kcal</p>
            {pulledFromHistory ? (
              <p className="micro agent__history">Synced from Swiggy orders</p>
            ) : null}
          </div>
        </div>

        <div className="fork-controls" aria-label="Tonight's constraints">
          <div className="fork-controls__row">
            <span className="fork-controls__label">Time</span>
            <div className="fork-pills">
              {TIME_OPTIONS.map((opt) => (
                <button
                  key={opt.minutes}
                  type="button"
                  className={`fork-pill ${minutesAvailable === opt.minutes ? 'is-active' : ''}`.trim()}
                  onClick={() => setMinutesAvailable(opt.minutes)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="fork-controls__row">
            <span className="fork-controls__label">Budget</span>
            <div className="fork-pills">
              {BUDGET_OPTIONS.map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`fork-pill ${budgetRupees === b ? 'is-active' : ''}`.trim()}
                  onClick={() => setBudgetRupees(b)}
                >
                  ₹{b}
                </button>
              ))}
            </div>
          </div>
        </div>

        {phase === 'loading' ? (
          <div className="agent__skeleton" aria-live="polite">
            <span className="agent__pulse" />
            <p className="small">Checking your kitchen and ₹{budgetRupees} budget…</p>
            <div className="agent__bar" />
            <div className="agent__bar agent__bar--short" />
          </div>
        ) : null}

        {phase === 'error' ? (
          <div className="agent__error" role="alert">
            <p className="h3">Unavailable right now</p>
            <p className="small">{error}</p>
            <Btn size="sm" variant="secondary" onClick={() => void decide(minutesAvailable, budgetRupees)}>
              Try again
            </Btn>
          </div>
        ) : null}

        {phase === 'ready' && result ? (
          <>
            <div className={`agent__verdict ${result.decision === 'cook' ? 'is-cook' : 'is-order'}`}>
              <div className="agent__verdict-head">
                <span className="agent__badge">
                  {result.decision === 'cook' ? 'Cook at home' : 'Order tonight'}
                </span>
                <span className="agent__conf">
                  {matchedCount} of {ingredients.length} ready · {Math.round(result.confidence * 100)}% fit
                </span>
              </div>
              <h1 className="agent__headline">{result.headline}</h1>
              <p className="small">{result.reasoning}</p>

              <div className="agent__stats">
                <div>
                  <b>₹{result.costRupees}</b>
                  <span>tonight</span>
                </div>
                <div>
                  <b>{result.timeMinutes}m</b>
                  <span>total time</span>
                </div>
                <div>
                  <b className="is-lime">₹{result.saveRupees}</b>
                  <span>saved</span>
                </div>
              </div>
            </div>

            {result.missing.length > 0 ? (
              <div className="agent__block">
                <p className="h3">
                  To buy ({result.missing.length})
                </p>
                <ul className="agent__gaps">
                  {result.missing.map((gap) => (
                    <li key={gap.name}>
                      <span>
                        {gap.name}
                        {gap.quantity ? (
                          <span className="micro" style={{ marginLeft: 6, color: 'var(--muted)' }}>
                            · {gap.quantity}
                          </span>
                        ) : null}
                      </span>
                      <span className="agent__price">₹{gap.estPrice}</span>
                    </li>
                  ))}
                </ul>
                <div className="agent__basket">
                  <span>
                    {result.livePriced ? 'Instamart total' : 'Est. basket'}
                  </span>
                  <b>₹{displayBasketTotal}</b>
                </div>
                {displayBasketTotal > 0 ? (
                  <div className={`agent__cap ${displayBasketTotal > 100 ? 'is-over' : ''}`.trim()}>
                    <Icon name={displayBasketTotal <= 100 ? 'check' : 'arrow-right'} size={12} />
                    <span>
                      {displayBasketTotal <= 100
                        ? 'Under ₹100 top-up cap'
                        : 'Above ₹100 cap — review items or order'}
                    </span>
                  </div>
                ) : null}
                {result.pricingNote ? (
                  <p className="micro" style={{ color: 'var(--muted)', marginTop: 6 }}>
                    {result.pricingNote}
                  </p>
                ) : null}
                {!result.budgetFits ? (
                  <p className="micro agent__warn">Exceeds your ₹{budgetRupees} budget.</p>
                ) : null}
              </div>
            ) : (
              <div className="agent__block agent__block--done">
                <p className="h3">All set</p>
                <p className="small">Everything needed is already in your kitchen.</p>
              </div>
            )}

            {!result.swiggyConnected ? (
              <div className="agent__connect">
                <span className="agent__connect-sub">Swiggy Instamart</span>
                <p className="h3">Link Swiggy for live prices</p>
                <p className="small">
                  Check dark-store stock and push this basket directly.
                </p>
                <Btn size="sm" onClick={() => void connectSwiggy()} disabled={connecting}>
                  {connecting ? 'Connecting…' : 'Connect Swiggy'}
                </Btn>
              </div>
            ) : null}

            {result.toolCalls.length > 0 ? (
              <div className="tools">
                <p className="micro tools__title">Live Swiggy check</p>
                {result.toolCalls.map((call, index) => (
                  <p className="tools__line" key={`${call.tool}-${index}`}>
                    <span className="tools__ok">✓</span> {call.domain ? `${call.domain}: ` : ''}
                    {call.tool}
                    <span className="tools__meta">{call.latencyMs}ms</span>
                  </p>
                ))}
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {phase === 'ready' && result ? (
        <div className="dock">
          {result.decision === 'cook' ? (
            <>
              <Btn block icon="clipboard" onClick={() => void goInstamartBasket()} disabled={pushingCart}>
                {pushingCart
                  ? 'Opening Instamart…'
                  : displayBasketTotal > 0
                    ? `Shop ₹${displayBasketTotal} on Instamart`
                    : 'Open Instamart basket'}
              </Btn>
              <button type="button" className="agent__alt" onClick={goOrderOnSwiggy}>
                Order instead →
              </button>
            </>
          ) : (
            <>
              <Btn block icon="bowl" onClick={goOrderOnSwiggy}>
                Order on Swiggy Food
              </Btn>
              <button type="button" className="agent__alt" onClick={() => void goInstamartBasket()}>
                Shop Instamart gap →
              </button>
            </>
          )}
        </div>
      ) : null}
      <div className="homebar" />
    </div>
  );
}
