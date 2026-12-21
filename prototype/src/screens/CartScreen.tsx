import { useCallback, useEffect, useState } from 'react';
import { useApp } from '../app/store';
import { ApiError, api, connectSwiggyFlow, type CartBill, type OrderResult, type ToolCall } from '../app/api';
import type { CartMode } from '../app/types';
import Btn from '../components/Btn';
import Icon from '../components/Icon';
import TopBar from '../components/TopBar';
import {
  DineoutChannel,
  FoodChannel,
  InstamartChannel,
  parseList,
  type WhitelistNotice,
} from '../components/cart/CartChannels';
import {
  CartConfirmModal,
  CartOrderReceipt,
  type VenueOption,
} from '../components/cart/CartConfirmModal';

type Phase = 'loading' | 'ready' | 'error';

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
  const [authUrl, setAuthUrl] = useState<string | null>(null);
  const [whitelistNotice, setWhitelistNotice] = useState<WhitelistNotice | null>(null);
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
    setAuthUrl(null);
    setWhitelistNotice(null);
    try {
      notify('Checking Swiggy connection…', 'info');
      const connected = await connectSwiggyFlow((url, popupOpened, meta) => {
        if (meta && !meta.whitelisted) {
          setWhitelistNotice({ redirectUri: meta.redirectUri, buildersAccessUrl: meta.buildersAccessUrl });
          return;
        }
        setAuthUrl(url);
        if (!popupOpened) {
          notify('Tap "Open Swiggy approval" below to continue', 'info');
        }
      });
      if (connected) {
        setAuthUrl(null);
        setWhitelistNotice(null);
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
      <CartOrderReceipt
        order={order}
        onGo={go}
        onLogAndTrack={() => {
          logMeal();
          go('track');
        }}
      />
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

      <div className="cart-tabs">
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
            <p className="small">Checking Swiggy…</p>
            <div className="agent__bar" />
            <div className="agent__bar agent__bar--short" />
          </div>
        ) : null}

        {phase === 'error' ? (
          <div className="agent__error" role="alert">
            <p className="h3">
              {/rate-limit|429/i.test(error) ? 'Too many requests' : "Couldn't reach Swiggy"}
            </p>
            <p className="small">{error}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Btn size="sm" variant="secondary" onClick={() => void loadChannel()}>
                Retry
              </Btn>
              {!/rate-limit|429/i.test(error) ? (
                <Btn size="sm" onClick={() => void connect()} disabled={connecting}>
                  {connecting ? 'Waiting for approval…' : 'Reconnect Swiggy'}
                </Btn>
              ) : null}
              {authUrl ? (
                <a
                  href={authUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--secondary btn--sm"
                  style={{ textDecoration: 'none' }}
                >
                  Open Swiggy approval ↗
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {phase === 'error' && mode === 'instamart' && gapItems.length > 0 ? (
          <InstamartChannel
            bill={bill}
            gapItems={gapItems}
            dishTitle={ctx?.dishTitle}
            estGapSubtotal={estGapSubtotal}
            estDelivery={estDelivery}
            estHandling={estHandling}
            estTotal={estTotal}
            notConnected={false}
            connecting={connecting}
            authUrl={authUrl}
            whitelistNotice={whitelistNotice}
            swiggyInstamartUrl={swiggyInstamartUrl}
            onConnect={() => void connect()}
            onGo={go}
          />
        ) : null}

        {phase === 'ready' && mode === 'instamart' ? (
          <InstamartChannel
            bill={bill}
            gapItems={gapItems}
            dishTitle={ctx?.dishTitle}
            estGapSubtotal={estGapSubtotal}
            estDelivery={estDelivery}
            estHandling={estHandling}
            estTotal={estTotal}
            notConnected={notConnected}
            connecting={connecting}
            authUrl={authUrl}
            whitelistNotice={whitelistNotice}
            swiggyInstamartUrl={swiggyInstamartUrl}
            onConnect={() => void connect()}
            onGo={go}
          />
        ) : null}

        {phase === 'ready' && mode === 'food' ? (
          <FoodChannel
            dishQuery={dishQuery}
            venues={venues}
            selectedVenue={selectedVenue}
            lastToolCall={lastToolCall}
            notConnected={notConnected}
            connecting={connecting}
            authUrl={authUrl}
            whitelistNotice={whitelistNotice}
            swiggyFoodUrl={swiggyFoodUrl}
            onSelectVenue={setSelectedVenue}
            onConnect={() => void connect()}
          />
        ) : null}

        {phase === 'ready' && mode === 'dineout' ? (
          <DineoutChannel
            venues={venues}
            lastToolCall={lastToolCall}
            notConnected={notConnected}
            connecting={connecting}
            authUrl={authUrl}
            whitelistNotice={whitelistNotice}
            swiggyDineoutUrl={swiggyDineoutUrl}
            onConnect={() => void connect()}
          />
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

      {phase !== 'loading' && (mode === 'instamart' && (!bill || bill.items.length === 0) && gapItems.length > 0) ? (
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

      <CartConfirmModal
        confirming={confirming}
        bill={bill}
        selectedVenue={selectedVenue}
        placing={placing}
        onClose={() => setConfirming(null)}
        onConfirm={(kind) => {
          if (kind === 'instamart') void checkoutInstamart();
          else void confirmFoodOrder();
        }}
      />

      <div className="homebar" />
    </div>
  );
}
