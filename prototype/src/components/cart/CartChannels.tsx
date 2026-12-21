import type { CartBill, ToolCall } from '../../app/api';
import type { PendingGapItem, Scene } from '../../app/types';
import Btn from '../Btn';
import type { VenueOption } from './CartConfirmModal';

/** Normalizes heterogeneous Food, Dineout, and Scenes MCP tool responses into display rows. */
export function parseList(data: unknown, fallbackDish: string): VenueOption[] {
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

function McpToolTrace({ header, tool, latencyMs }: { header: string; tool: string; latencyMs: number }) {
  return (
    <div className="tools">
      <p className="tools__title micro">{header}</p>
      <p className="tools__line">
        <span className="tools__ok">✓</span> {tool}
        <span className="tools__meta">{latencyMs}ms</span>
      </p>
    </div>
  );
}

function ConnectSwiggyCard({
  eyebrow,
  heading,
  copy,
  externalHref,
  externalLabel,
  connecting,
  onConnect,
}: {
  eyebrow: string;
  heading: string;
  copy?: string;
  externalHref: string;
  externalLabel: string;
  connecting: boolean;
  onConnect: () => void;
}) {
  return (
    <div className="agent__connect">
      <span className="agent__connect-sub">{eyebrow}</span>
      <p className="h3">{heading}</p>
      {copy ? <p className="small">{copy}</p> : null}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Btn size="sm" onClick={onConnect} disabled={connecting}>
          {connecting ? 'Waiting for approval…' : 'Connect Swiggy (OTP)'}
        </Btn>
        <a
          href={externalHref}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn--secondary btn--sm"
          style={{ textDecoration: 'none' }}
        >
          {externalLabel}
        </a>
      </div>
    </div>
  );
}

/** Instamart channel panel showing live Swiggy cart, gap-basket estimate, or empty prompt. */
export function InstamartChannel({
  bill,
  gapItems,
  dishTitle,
  estGapSubtotal,
  estDelivery,
  estHandling,
  estTotal,
  notConnected,
  connecting,
  swiggyInstamartUrl,
  onConnect,
  onGo,
}: {
  bill: CartBill | null;
  gapItems: PendingGapItem[];
  dishTitle?: string;
  estGapSubtotal: number;
  estDelivery: number;
  estHandling: number;
  estTotal: number;
  notConnected: boolean;
  connecting: boolean;
  swiggyInstamartUrl: string;
  onConnect: () => void;
  onGo: (scene: Scene) => void;
}) {
  if (bill?.blocked) {
    return (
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
    );
  }

  if (bill && bill.items.length > 0) {
    return (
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

        <McpToolTrace header="SWIGGY MCP · INSTAMART LIVE" tool="view_cart" latencyMs={bill.toolCall?.latencyMs ?? 0} />
      </>
    );
  }

  if (gapItems.length > 0) {
    return (
      <>
        <div className="agent__block" style={{ marginBottom: 4 }}>
          <p className="micro" style={{ color: 'var(--coral-ink)' }}>
            GAP BASKET FOR {dishTitle?.toUpperCase() ?? 'TONIGHT'}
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
          <ConnectSwiggyCard
            eyebrow="MCP.SWIGGY.COM/IM · 16 TOOLS"
            heading="Connect Swiggy to push directly to your cart"
            copy="Approve once with OTP for real SKU prices & 10-min checkout, or open Instamart web directly."
            externalHref={swiggyInstamartUrl}
            externalLabel="Open Instamart ↗"
            connecting={connecting}
            onConnect={onConnect}
          />
        ) : null}
      </>
    );
  }

  return (
    <div className="cart__empty">
      <p className="h2">Nothing in the Instamart basket yet</p>
      <p className="small">Run Tonight&rsquo;s call on a recipe or send items from your Shop list.</p>
      <div style={{ display: 'flex', gap: 8 }}>
        <Btn variant="secondary" size="sm" onClick={() => onGo('shoplist')}>
          Open shop list
        </Btn>
        <Btn size="sm" onClick={() => onGo('discover')}>
          Pick a recipe
        </Btn>
      </div>
    </div>
  );
}

/** Swiggy Food channel showing restaurant results from `mcp.swiggy.com/food`. */
export function FoodChannel({
  dishQuery,
  venues,
  selectedVenue,
  lastToolCall,
  notConnected,
  connecting,
  swiggyFoodUrl,
  onSelectVenue,
  onConnect,
}: {
  dishQuery: string;
  venues: VenueOption[];
  selectedVenue: VenueOption | null;
  lastToolCall: ToolCall | null;
  notConnected: boolean;
  connecting: boolean;
  swiggyFoodUrl: string;
  onSelectVenue: (v: VenueOption) => void;
  onConnect: () => void;
}) {
  if (notConnected) {
    return (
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

        <ConnectSwiggyCard
          eyebrow="LIVE SEARCH_RESTAURANTS → PLACE_FOOD_ORDER"
          heading="Connect Swiggy to pick a live restaurant"
          externalHref={swiggyFoodUrl}
          externalLabel="Order on Swiggy ↗"
          connecting={connecting}
          onConnect={onConnect}
        />
      </>
    );
  }

  return (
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
                onClick={() => onSelectVenue(v)}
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
        <McpToolTrace header="SWIGGY MCP · FOOD LIVE" tool={lastToolCall.tool} latencyMs={lastToolCall.latencyMs} />
      ) : null}
    </>
  );
}

/** Dineout + Scenes discovery channel combining `mcp.swiggy.com/dineout` and `/scenes`. */
export function DineoutChannel({
  venues,
  lastToolCall,
  notConnected,
  connecting,
  swiggyDineoutUrl,
  onConnect,
}: {
  venues: VenueOption[];
  lastToolCall: ToolCall | null;
  notConnected: boolean;
  connecting: boolean;
  swiggyDineoutUrl: string;
  onConnect: () => void;
}) {
  if (notConnected) {
    return (
      <ConnectSwiggyCard
        eyebrow="DINEOUT (11 TOOLS) + SCENES (15 TOOLS)"
        heading="Eat out or grab campus experiences"
        copy="Connect Swiggy to discover real student Dineout tables (mcp.swiggy.com/dineout) and campus events (mcp.swiggy.com/scenes)."
        externalHref={swiggyDineoutUrl}
        externalLabel="Open Dineout ↗"
        connecting={connecting}
        onConnect={onConnect}
      />
    );
  }

  return (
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
        <McpToolTrace header="SWIGGY MCP · DINEOUT / SCENES" tool={lastToolCall.tool} latencyMs={lastToolCall.latencyMs} />
      ) : null}
    </>
  );
}

