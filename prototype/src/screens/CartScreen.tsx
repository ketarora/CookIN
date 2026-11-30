import { useCallback, useEffect, useState } from 'react';
import { useApp } from '../app/store';
import { ApiError, api, connectSwiggyFlow, type CartBill, type OrderResult, type ToolCall } from '../app/api';
import type { CartMode } from '../app/types';
import Btn from '../components/Btn';
import Icon from '../components/Icon';
import Sheet from '../components/Sheet';
import TopBar from '../components/TopBar';

type Phase = 'loading' | 'ready' | 'error';

type VenueOption = {
  id: string;
  name: string;
  subtitle: string;
  etaOrSlot: string;
  price: number;
};

function parseList(data: unknown, fallbackDish: string): VenueOption[] {
  const obj = data as {
    restaurants?: { id?: string; name?: string; area?: string; cuisines?: string[]; etaMinutes?: number; price?: number; costForTwo?: number }[];
    items?: { id?: string; name?: string; title?: string; description?: string; price?: number }[];
    scenes?: { id?: string; title?: string; name?: string; venue?: string; time?: string; price?: number }[];
    events?: { id?: string; title?: string; name?: string; venue?: string; price?: number }[];
  };
  const raw = obj.restaurants ?? obj.items ?? obj.scenes ?? obj.events ?? [];
  return raw.slice(0, 6).map((r, i) => {
    const rec = r as Record<string, unknown>;
    return {
      id: String(rec.id ?? `opt-${i}`),
      name: String(rec.name ?? rec.title ?? `${fallbackDish} Spot`),
      subtitle: String(
        rec.area ??
          rec.venue ??
          rec.description ??
          (Array.isArray(rec.cuisines) ? rec.cuisines.join(', ') : 'Swiggy partner'),
      ),
      etaOrSlot: rec.etaMinutes ? `${rec.etaMinutes} min` : String(rec.time ?? '25–35 min'),
      price: Number(rec.price ?? rec.costForTwo ?? 240),
    };
  });
}

/**
 * Unified Swiggy Checkout & Discovery Hub covering all 4 Builders Club MCP servers:
 * Instamart (gap ingredients in grams), Swiggy Food (Order it instead), and Dineout / Scenes.
 */
export default function CartScreen() {
  const { state, back, go, logMeal, notify } = useApp();
  const ctx = state.cartContext;

  const [mode, setMode] = useState<CartMode>(ctx?.mode ?? 'instamart');
  const [phase, setPhase] = useState<Phase>('loading');
  const [bill, setBill] = useState<CartBill | null>(null);
  const [order, setOrder] = useState<(OrderResult & { kind: 'instamart' | 'food' }) | null>(null);
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [notConnected, setNotConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  /** Nothing is ever placed on a single tap — every order passes a confirm sheet. */
  const [confirming, setConfirming] = useState<null | 'instamart' | 'food'>(null);

  const [venues, setVenues] = useState<VenueOption[]>([]);
  const [selectedVenue, setSelectedVenue] = useState<VenueOption | null>(null);
  const [lastToolCall, setLastToolCall] = useState<ToolCall | null>(null);

  const dishQuery = ctx?.dishTitle && ctx.dishTitle !== 'Shop list' ? ctx.dishTitle : 'Healthy Indian Bowl';
  const gapItems = ctx?.missingItems ?? [];

  const loadChannel = useCallback(async () => {
    setPhase('loading');
    setError('');
    setLastToolCall(null);

    if (mode === 'instamart') {
      try {
        const res = await api.cart();
        setBill(res);
        setNotConnected(false);
        setPhase('ready');
      } catch (err) {
        if (err instanceof ApiError && err.status === 428) {
          setNotConnected(true);
          setBill(null);
          setPhase('ready');
        } else {
          setError(err instanceof Error ? err.message : 'Could not reach your Instamart cart');
          setPhase('error');
        }
      }
      return;
    }

    if (mode === 'food') {
      try {
        const res = await api.restaurants(dishQuery);
        const list = parseList(res, dishQuery);
        setVenues(list);
        setSelectedVenue(list[0] ?? null);
        setLastToolCall(res.toolCall ?? null);
        setNotConnected(false);
        setPhase('ready');
      } catch (err) {
        if (err instanceof ApiError && err.status === 428) {
          setNotConnected(true);
          setVenues([]);
          setPhase('ready');
        } else {
          setError(err instanceof Error ? err.message : 'Could not load Swiggy Food options');
          setPhase('error');
        }
      }
      return;
    }

    // dineout / scenes mode
    try {
      const [dRes, sRes] = await Promise.allSettled([api.dineout('student'), api.scenes('tonight')]);
      const merged: VenueOption[] = [];
      if (dRes.status === 'fulfilled') {
        merged.push(...parseList(dRes.value, 'Campus Dineout'));
        if (dRes.value.toolCall) setLastToolCall(dRes.value.toolCall);
      }
      if (sRes.status === 'fulfilled') {
        merged.push(...parseList(sRes.value, 'Campus Scene'));
        if (sRes.value.toolCall) setLastToolCall(sRes.value.toolCall);
      }
      if (merged.length === 0 && dRes.status === 'rejected' && dRes.reason instanceof ApiError && dRes.reason.status === 428) {
        setNotConnected(true);
      } else {
        setNotConnected(false);
        setVenues(merged);
      }
      setPhase('ready');
    } catch (err) {
      if (err instanceof ApiError && err.status === 428) {
        setNotConnected(true);
        setPhase('ready');
      } else {
        setError(err instanceof Error ? err.message : 'Could not load Dineout & Scenes');
        setPhase('error');
      }
    }
  }, [mode, dishQuery]);

  useEffect(() => {
    void loadChannel();
  }, [loadChannel]);

  const connect = async () => {
    setConnecting(true);
    try {
      notify('Approve access in the Swiggy tab', 'info');
      const connected = await connectSwiggyFlow();
      if (connected) {
        setNotConnected(false);
        notify('Swiggy connected', 'success');
        await loadChannel();
      } else {
        notify('Still waiting for Swiggy approval');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not connect Swiggy');
    } finally {
      setConnecting(false);
    }
  };

  const checkoutInstamart = async () => {
    setPlacing(true);
    try {
      const next = await api.checkout();
      setOrder({ ...next, kind: 'instamart' });
      notify(`Instamart order ${next.orderId} confirmed`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setPlacing(false);
    }
  };

  const confirmFoodOrder = async () => {
    if (!selectedVenue) return;
    setPlacing(true);
    try {
      const next = await api.orderFood({
        dishName: dishQuery,
        price: selectedVenue.price,
        restaurantName: selectedVenue.name,
      });
      setOrder({ ...next, kind: 'food' });
      notify(`Swiggy Food order ${next.orderId} confirmed`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not place Swiggy Food order');
    } finally {
      setPlacing(false);
    }
  };

  const swiggyInstamartUrl = `https://www.swiggy.com/instamart/search?custom_back=true&query=${encodeURIComponent(
    gapItems[0]?.name ?? dishQuery,
  )}`;
  const swiggyFoodUrl = `https://www.swiggy.com/search?query=${encodeURIComponent(dishQuery)}`;
  const swiggyDineoutUrl = 'https://www.swiggy.com/dineout';

  const estGapSubtotal = gapItems.reduce((sum, g) => sum + (Number.isFinite(g.estPrice) ? g.estPrice : 30), 0);
  const estDelivery = estGapSubtotal > 0 ? 19 : 0;
  const estHandling = estGapSubtotal > 0 ? 7 : 0;
  const estTotal = estGapSubtotal + estDelivery + estHandling;

  if (order) {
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
        <TopBar title="Order placed" onBack={() => go('home')} />
        <div className="body pad cart">
          <div className="cart__done">
            <span className="cart__tick">✓</span>
            <h1 className="h1">On its way in {order.etaMinutes} min</h1>
            <p className="small">
              {order.orderId} · ₹{order.total} · {order.paymentMethod}
            </p>
            <p className="micro">
              {order.kind === 'instamart'
                ? 'Your missing ingredients are arriving — ready for step-by-step cook mode.'
                : 'Swiggy Food is handling dinner tonight — logged without breaking your streak.'}
            </p>
          </div>
          <div className="tools">
            <p className="tools__title micro">SWIGGY MCP · {order.toolCall?.transport.toUpperCase() ?? 'LIVE'}</p>
            <p className="tools__line">
              <span className="tools__ok">✓</span> {order.toolCall?.tool ?? 'checkout'}
              <span className="tools__meta">{order.toolCall?.latencyMs ?? 0}ms</span>
            </p>
          </div>
        </div>
        <div className="dock">
          {order.kind === 'instamart' ? (
            <>
              <Btn block onClick={() => go('cook')}>
                Start cooking
              </Btn>
              <button type="button" className="agent__alt" onClick={() => go('home')}>
                Back to home
              </button>
            </>
          ) : (
            <>
              <Btn
                block
                onClick={() => {
                  logMeal();
                  go('track');
                }}
              >
                Log dinner &amp; open Tracker
              </Btn>
              <button type="button" className="agent__alt" onClick={() => go('home')}>
                Back to home
              </button>
            </>
          )}
        </div>
        <div className="homebar" />
      </div>
    );
  }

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
      <TopBar
        title={mode === 'instamart' ? 'Instamart basket' : mode === 'food' ? 'Swiggy Food' : 'Dineout & Scenes'}
        onBack={back}
      />

      <div className="pad" style={{ paddingBottom: 8 }}>
        <div className="segmented" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr' }}>
          <button
            type="button"
            className={`segmented__item ${mode === 'instamart' ? 'is-active' : ''}`.trim()}
            onClick={() => setMode('instamart')}
          >
            Instamart
          </button>
          <button
            type="button"
            className={`segmented__item ${mode === 'food' ? 'is-active' : ''}`.trim()}
            onClick={() => setMode('food')}
          >
            Swiggy Food
          </button>
          <button
            type="button"
            className={`segmented__item ${mode === 'dineout' ? 'is-active' : ''}`.trim()}
            onClick={() => setMode('dineout')}
          >
            Dineout
          </button>
        </div>
      </div>

      <div className="body pad cart">
        {phase === 'loading' ? (
          <div className="agent__skeleton">
            <span className="agent__pulse" />
            <p className="small">Talking to Swiggy {mode} MCP…</p>
            <div className="agent__bar" />
            <div className="agent__bar agent__bar--short" />
          </div>
        ) : null}

        {phase === 'error' ? (
          <div className="agent__error" role="alert">
            <p className="h3">
              {/rate-limit|429/i.test(error) ? 'Swiggy is throttling us' : 'Swiggy MCP unavailable'}
            </p>
            <p className="small">{error}</p>
            <Btn size="sm" variant="secondary" onClick={() => void loadChannel()}>
              Retry
            </Btn>
          </div>
        ) : null}

        {/* ==================== INSTAMART MODE ==================== */}
        {phase === 'ready' && mode === 'instamart' && bill?.blocked ? (
          <div className="agent__connect" role="status">
            <span className="agent__connect-sub">SWIGGY MCP · LIVE · ADDRESS OUT OF ZONE</span>
            <p className="h3">Checkout needs a serviceable address</p>
            <p className="small">{bill.blocked.message}</p>
            <a
              href="https://www.swiggy.com/instamart"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--secondary btn--sm"
              style={{ textDecoration: 'none' }}
            >
              Open Instamart to change address ↗
            </a>
          </div>
        ) : null}

        {phase === 'ready' && mode === 'instamart' && !bill?.blocked ? (
          bill && bill.items.length > 0 ? (
            <>
              <ul className="cart__items">
                {bill.items.map((item) => (
                  <li key={item.skuId}>
                    <div className="cart__item-info">
                      <p className="cart__item-name">{item.name}</p>
                      <p className="micro">
                        {item.brand} · {item.unit} · qty {item.qty}
                      </p>
                    </div>
                    <span className="cart__item-price">₹{item.lineTotal}</span>
                  </li>
                ))}
              </ul>

              <div className="cart__bill">
                <div><span>Item total</span><span>₹{bill.subtotal}</span></div>
                <div><span>Delivery</span><span>{bill.deliveryFee === 0 ? 'FREE' : `₹${bill.deliveryFee}`}</span></div>
                <div><span>Handling</span><span>₹{bill.handlingFee}</span></div>
                {bill.savings > 0 ? (
                  <div className="cart__save"><span>You save</span><span>₹{bill.savings}</span></div>
                ) : null}
                <div className="cart__total"><span>To pay</span><span>₹{bill.total}</span></div>
              </div>

              <div className="tools">
                <p className="tools__title micro">SWIGGY MCP · INSTAMART LIVE</p>
                <p className="tools__line">
                  <span className="tools__ok">✓</span> view_cart
                  <span className="tools__meta">{bill.toolCall?.latencyMs ?? 0}ms</span>
                </p>
              </div>
            </>
          ) : gapItems.length > 0 ? (
            <>
              <div className="agent__block" style={{ marginBottom: 4 }}>
                <p className="micro" style={{ color: 'var(--coral-ink)' }}>
                  GAP BASKET FOR {ctx?.dishTitle?.toUpperCase() ?? 'TONIGHT'}
                </p>
                <p className="small" style={{ marginTop: 4 }}>
                  Exact missing weights &amp; packs ready to buy on Instamart:
                </p>
              </div>

              <ul className="cart__items">
                {gapItems.map((item) => (
                  <li key={item.name}>
                    <div className="cart__item-info">
                      <p className="cart__item-name">{item.name}</p>
                      <p className="micro">{item.quantity || '1 pack'} · Instamart dark-store match</p>
                    </div>
                    <span className="cart__item-price">~₹{item.estPrice}</span>
                  </li>
                ))}
              </ul>

              <div className="cart__bill">
                <div><span>Estimated items</span><span>₹{estGapSubtotal}</span></div>
                <div><span>Est. delivery</span><span>₹{estDelivery}</span></div>
                <div><span>Handling</span><span>₹{estHandling}</span></div>
                <div className="cart__total"><span>Estimated total</span><span>~₹{estTotal}</span></div>
              </div>

              {notConnected ? (
                <div className="agent__connect">
                  <span className="agent__connect-sub">MCP.SWIGGY.COM/IM · 16 TOOLS</span>
                  <p className="h3">Connect Swiggy to push directly to your cart</p>
                  <p className="small">
                    Approve once with OTP for real SKU prices &amp; 10-min checkout, or open Instamart web directly.
                  </p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <Btn size="sm" onClick={() => void connect()} disabled={connecting}>
                      {connecting ? 'Waiting for approval…' : 'Connect Swiggy (OTP)'}
                    </Btn>
                    <a
                      href={swiggyInstamartUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--secondary btn--sm"
                      style={{ textDecoration: 'none' }}
                    >
                      Open Instamart ↗
                    </a>
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <div className="cart__empty">
              <p className="h2">Nothing in the Instamart basket yet</p>
              <p className="small">Run Tonight&rsquo;s call on a recipe or send items from your Shop list.</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn variant="secondary" size="sm" onClick={() => go('shoplist')}>
                  Open shop list
                </Btn>
                <Btn size="sm" onClick={() => go('discover')}>
                  Pick a recipe
                </Btn>
              </div>
            </div>
          )
        ) : null}

        {/* ==================== SWIGGY FOOD MODE ==================== */}
        {phase === 'ready' && mode === 'food' ? (
          notConnected ? (
            <>
              <div className="agent__verdict is-order">
                <div className="agent__verdict-head">
                  <span className="agent__badge">SWIGGY FOOD · MCP.SWIGGY.COM/FOOD</span>
                  <span className="agent__conf">20 tools</span>
                </div>
                <h2 className="h2" style={{ marginBottom: 6 }}>Order &ldquo;{dishQuery}&rdquo; instead</h2>
                <p className="small">
                  Cook In routes skipped-cooking nights directly into Swiggy Food so dinner isn&rsquo;t skipped —
                  connect your Swiggy account to browse live restaurants, or continue straight on Swiggy.com.
                </p>
              </div>

              <div className="agent__connect">
                <span className="agent__connect-sub">LIVE SEARCH_RESTAURANTS → PLACE_FOOD_ORDER</span>
                <p className="h3">Connect Swiggy to pick a live restaurant</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Btn size="sm" onClick={() => void connect()} disabled={connecting}>
                    {connecting ? 'Waiting for approval…' : 'Connect Swiggy (OTP)'}
                  </Btn>
                  <a
                    href={swiggyFoodUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--secondary btn--sm"
                    style={{ textDecoration: 'none' }}
                  >
                    Order on Swiggy ↗
                  </a>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="micro">LIVE RESTAURANTS NEAR YOU FOR &ldquo;{dishQuery.toUpperCase()}&rdquo;</p>
              {venues.length === 0 ? (
                <div className="cart__empty">
                  <p className="h3">No matching restaurants returned</p>
                  <a
                    href={swiggyFoodUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--secondary btn--sm"
                    style={{ textDecoration: 'none' }}
                  >
                    Browse on Swiggy.com ↗
                  </a>
                </div>
              ) : (
                <ul className="cart__items">
                  {venues.map((v) => {
                    const active = selectedVenue?.id === v.id;
                    return (
                      <li
                        key={v.id}
                        style={{
                          cursor: 'pointer',
                          padding: '12px',
                          borderRadius: 10,
                          border: active ? '1.5px solid var(--coral)' : '1px solid var(--hair)',
                          background: active ? 'var(--coral-wash)' : '#fff',
                          marginBottom: 8,
                        }}
                        onClick={() => setSelectedVenue(v)}
                      >
                        <div className="cart__item-info">
                          <p className="cart__item-name">{v.name}</p>
                          <p className="micro">
                            {v.subtitle} · {v.etaOrSlot}
                          </p>
                        </div>
                        <span className="cart__item-price">₹{v.price}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {lastToolCall ? (
                <div className="tools">
                  <p className="tools__title micro">SWIGGY MCP · FOOD LIVE</p>
                  <p className="tools__line">
                    <span className="tools__ok">✓</span> {lastToolCall.tool}
                    <span className="tools__meta">{lastToolCall.latencyMs}ms</span>
                  </p>
                </div>
              ) : null}
            </>
          )
        ) : null}

        {/* ==================== DINEOUT & SCENES MODE ==================== */}
        {phase === 'ready' && mode === 'dineout' ? (
          notConnected ? (
            <div className="agent__connect">
              <span className="agent__connect-sub">DINEOUT (11 TOOLS) + SCENES (15 TOOLS)</span>
              <p className="h3">Eat out or grab campus experiences</p>
              <p className="small">
                Connect Swiggy to discover real student Dineout tables (`mcp.swiggy.com/dineout`) and campus
                events (`mcp.swiggy.com/scenes`).
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Btn size="sm" onClick={() => void connect()} disabled={connecting}>
                  {connecting ? 'Waiting for approval…' : 'Connect Swiggy (OTP)'}
                </Btn>
                <a
                  href={swiggyDineoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--secondary btn--sm"
                  style={{ textDecoration: 'none' }}
                >
                  Open Dineout ↗
                </a>
              </div>
            </div>
          ) : (
            <>
              <p className="micro">LIVE DINEOUT TABLES &amp; CAMPUS SCENES</p>
              {venues.length === 0 ? (
                <div className="agent__error" role="status">
                  <p className="h3">No tables near you</p>
                  <p className="small">
                    Dineout returned no restaurants for your saved location. Nothing is broken — there is simply
                    nothing inside the search radius. Try another area, or browse Dineout directly.
                  </p>
                  <a
                    href={swiggyDineoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--secondary btn--sm"
                    style={{ textDecoration: 'none' }}
                  >
                    Open Dineout ↗
                  </a>
                </div>
              ) : null}
              <ul className="cart__items" hidden={venues.length === 0}>
                {venues.map((v) => (
                  <li key={v.id}>
                    <div className="cart__item-info">
                      <p className="cart__item-name">{v.name}</p>
                      <p className="micro">
                        {v.subtitle} · {v.etaOrSlot}
                      </p>
                    </div>
                    <span className="cart__item-price">₹{v.price}</span>
                  </li>
                ))}
              </ul>
              {lastToolCall ? (
                <div className="tools">
                  <p className="tools__title micro">SWIGGY MCP · DINEOUT / SCENES</p>
                  <p className="tools__line">
                    <span className="tools__ok">✓</span> {lastToolCall.tool}
                    <span className="tools__meta">{lastToolCall.latencyMs}ms</span>
                  </p>
                </div>
              ) : null}
            </>
          )
        ) : null}
      </div>

      {phase === 'ready' && mode === 'instamart' && bill && bill.items.length > 0 ? (
        <div className="dock">
          <Btn block onClick={() => setConfirming('instamart')} disabled={placing}>
            {placing ? 'Placing order…' : `Review Instamart order · ₹${bill.total}`}
          </Btn>
        </div>
      ) : null}

      {phase === 'ready' && mode === 'food' && !notConnected && selectedVenue ? (
        <div className="dock">
          <Btn block icon="bowl" onClick={() => setConfirming('food')} disabled={placing}>
            {placing ? 'Confirming…' : `Review order · ${selectedVenue.name}`}
          </Btn>
        </div>
      ) : null}

      {phase === 'ready' && (mode === 'instamart' && (!bill || bill.items.length === 0) && gapItems.length > 0) ? (
        <div className="dock">
          <a
            href={swiggyInstamartUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--primary btn--block"
            style={{ textDecoration: 'none' }}
          >
            <Icon name="arrow-right" size={16} /> Shop these {gapItems.length} items on Swiggy
          </a>
        </div>
      ) : null}

      {phase === 'ready' && mode === 'food' && notConnected ? (
        <div className="dock">
          <a
            href={swiggyFoodUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--primary btn--block"
            style={{ textDecoration: 'none' }}
          >
            <Icon name="bowl" size={16} /> Find &ldquo;{dishQuery}&rdquo; on Swiggy.com ↗
          </a>
        </div>
      ) : null}

      {confirming ? (
        <Sheet title={confirming === 'instamart' ? 'Confirm Instamart order' : 'Confirm food order'} onClose={() => setConfirming(null)}>
          <p className="small">
            {confirming === 'instamart'
              ? `This places a live order for ${bill?.items.length ?? 0} item(s) on your connected Swiggy account.`
              : `This places a live order with ${selectedVenue?.name ?? 'the selected restaurant'} on your connected Swiggy account.`}
          </p>
          <div className="cart__bill" style={{ marginTop: 10 }}>
            <div><span>Item total</span><span>₹{confirming === 'instamart' ? bill?.subtotal ?? 0 : selectedVenue?.price ?? 0}</span></div>
            <div><span>Delivery + handling</span><span>₹{confirming === 'instamart' ? (bill?.deliveryFee ?? 0) + (bill?.handlingFee ?? 0) : 0}</span></div>
            <div className="cart__total"><span>To pay</span><span>₹{confirming === 'instamart' ? bill?.total ?? 0 : selectedVenue?.price ?? 0}</span></div>
          </div>
          <p className="micro" style={{ marginTop: 8, color: 'var(--muted)' }}>
            Cash on delivery. You can revise this before it is dispatched.
          </p>
          <div className="dock" style={{ position: 'static', padding: '14px 0 0', boxShadow: 'none', background: 'transparent' }}>
            <Btn
              block
              disabled={placing}
              onClick={() => {
                const kind = confirming;
                setConfirming(null);
                if (kind === 'instamart') void checkoutInstamart();
                else void confirmFoodOrder();
              }}
            >
              {placing ? 'Placing order…' : 'Place order'}
            </Btn>
            <button type="button" className="agent__alt" onClick={() => setConfirming(null)}>
              Not yet
            </button>
          </div>
        </Sheet>
      ) : null}

      <div className="homebar" />
    </div>
  );
}
