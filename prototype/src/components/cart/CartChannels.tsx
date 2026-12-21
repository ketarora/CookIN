import type { CartBill, ToolCall } from '../../app/api';
import type { PendingGapItem, Scene } from '../../app/types';
import Btn from '../Btn';
import type { VenueOption } from './CartConfirmModal';

/** Normalizes heterogeneous Food, Dineout, and Scenes MCP responses into display rows. */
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

function StatusBanner({ heading, action }: { heading: string; action: string }) {
  return (
    <div className="tools">
      <p className="tools__title micro">{heading}</p>
      <p className="tools__line">
        <span className="tools__ok">✓</span> {action}
      </p>
    </div>
  );
}

export type WhitelistNotice = {
  redirectUri?: string;
  buildersAccessUrl?: string;
};

function ConnectSwiggyCard({
  heading,
  copy,
  externalHref,
  externalLabel,
  connecting,
  authUrl,
  whitelistNotice,
  onConnect,
}: {
  heading: string;
  copy?: string;
  externalHref: string;
  externalLabel: string;
  connecting: boolean;
  authUrl?: string | null;
  whitelistNotice?: WhitelistNotice | null;
  onConnect: () => void;
}) {
  if (whitelistNotice) {
    return (
      <div className="agent__connect" role="status">
        <p className="h3">Hosted domain awaiting Swiggy allowlist</p>
        <p className="small">
          Swiggy MCP enables live sign-in on localhost (<code>http://127.0.0.1:4321</code>) immediately, while hosted
          HTTPS callbacks{whitelistNotice.redirectUri ? ` (${whitelistNotice.redirectUri})` : ''} require Builders Club
          whitelisting.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a
            href={whitelistNotice.buildersAccessUrl ?? 'https://mcp.swiggy.com/builders/access/'}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--primary btn--sm"
            style={{ textDecoration: 'none' }}
          >
            Request allowlist ↗
          </a>
          <a
            href={externalHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--secondary btn--sm"
            style={{ textDecoration: 'none' }}
          >
            {externalLabel}
          </a>
          <Btn size="sm" variant="secondary" onClick={onConnect} disabled={connecting}>
            {connecting ? 'Checking…' : 'Check again'}
          </Btn>
        </div>
      </div>
    );
  }

  return (
    <div className="agent__connect">
      <p className="h3">{heading}</p>
      {copy ? <p className="small">{copy}</p> : null}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Btn size="sm" onClick={onConnect} disabled={connecting}>
          {connecting ? 'Waiting for approval…' : 'Connect Swiggy'}
        </Btn>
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
        ) : (
          <a
            href={externalHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--secondary btn--sm"
            style={{ textDecoration: 'none' }}
          >
            {externalLabel}
          </a>
        )}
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
  authUrl,
  whitelistNotice,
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
  authUrl?: string | null;
  whitelistNotice?: WhitelistNotice | null;
  swiggyInstamartUrl: string;
  onConnect: () => void;
  onGo: (scene: Scene) => void;
}) {
  if (bill?.blocked) {
    return (
      <div className="agent__connect" role="status">
        <p className="h3">Delivery address outside zone</p>
        <p className="small">{bill.blocked.message}</p>
        <a
          href="https://www.swiggy.com/instamart"
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn--secondary btn--sm"
          style={{ textDecoration: 'none' }}
        >
          Change address on Instamart ↗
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

        <StatusBanner heading="Live Instamart cart" action={`${bill.items.length} items synced (${bill.toolCall?.latencyMs ?? 0}ms)`} />
      </>
    );
  }

  if (gapItems.length > 0) {
    return (
      <>
        <div className="agent__block">
          <p className="h3">{dishTitle ? `For ${dishTitle}` : 'Missing items'}</p>
          <p className="small" style={{ marginTop: 4 }}>
            Estimated Instamart prices before linking Swiggy.
          </p>
        </div>

        <ul className="cart__items">
          {gapItems.map((item) => (
            <li key={item.name}>
              <div className="cart__item-info">
                <p className="cart__item-name">{item.name}</p>
                <p className="micro">{item.quantity || '1 pack'}</p>
              </div>
              <span className="cart__item-price">~₹{item.estPrice}</span>
            </li>
          ))}
        </ul>

        <div className="cart__bill">
          <div><span>Items (est.)</span><span>₹{estGapSubtotal}</span></div>
          <div><span>Delivery (est.)</span><span>₹{estDelivery}</span></div>
          <div><span>Handling</span><span>₹{estHandling}</span></div>
          <div className="cart__total"><span>Estimated total</span><span>~₹{estTotal}</span></div>
        </div>

        {notConnected ? (
          <ConnectSwiggyCard
            heading="Link Swiggy for live prices"
            copy="Load real dark-store stock and checkout here."
            externalHref={swiggyInstamartUrl}
            externalLabel="Open Instamart ↗"
            connecting={connecting}
            authUrl={authUrl}
            whitelistNotice={whitelistNotice}
            onConnect={onConnect}
          />
        ) : null}
      </>
    );
  }

  if (notConnected) {
    return (
      <ConnectSwiggyCard
        heading="Link Swiggy to view your Instamart basket"
        copy="Check out missing ingredients or browse recipes first."
        externalHref={swiggyInstamartUrl}
        externalLabel="Open Instamart ↗"
        connecting={connecting}
        authUrl={authUrl}
        whitelistNotice={whitelistNotice}
        onConnect={onConnect}
      />
    );
  }

  return (
    <div className="cart__empty">
      <p className="h2">Basket is empty</p>
      <p className="small">Check a recipe or add items from your shop list.</p>
      <div style={{ display: 'flex', gap: 8 }}>
        <Btn variant="secondary" size="sm" onClick={() => onGo('shoplist')}>
          Open shop list
        </Btn>
        <Btn size="sm" onClick={() => onGo('discover')}>
          Browse recipes
        </Btn>
      </div>
    </div>
  );
}

/** Swiggy Food channel showing restaurant results. */
export function FoodChannel({
  dishQuery,
  venues,
  selectedVenue,
  lastToolCall,
  notConnected,
  connecting,
  authUrl,
  whitelistNotice,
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
  authUrl?: string | null;
  whitelistNotice?: WhitelistNotice | null;
  swiggyFoodUrl: string;
  onSelectVenue: (v: VenueOption) => void;
  onConnect: () => void;
}) {
  if (notConnected) {
    return (
      <ConnectSwiggyCard
        heading={`Order ${dishQuery} on Swiggy Food`}
        copy="Link your account to browse nearby kitchens and live ETAs."
        externalHref={swiggyFoodUrl}
        externalLabel="Open Swiggy.com ↗"
        connecting={connecting}
        authUrl={authUrl}
        whitelistNotice={whitelistNotice}
        onConnect={onConnect}
      />
    );
  }

  return (
    <>
      <p className="small">Restaurants for {dishQuery}</p>
      {venues.length === 0 ? (
        <div className="cart__empty">
          <p className="h3">No restaurants found nearby</p>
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
        <StatusBanner heading="Live Swiggy Food" action={`${lastToolCall.tool} (${lastToolCall.latencyMs}ms)`} />
      ) : null}
    </>
  );
}

/** Dineout + Scenes discovery channel. */
export function DineoutChannel({
  venues,
  lastToolCall,
  notConnected,
  connecting,
  authUrl,
  whitelistNotice,
  swiggyDineoutUrl,
  onConnect,
}: {
  venues: VenueOption[];
  lastToolCall: ToolCall | null;
  notConnected: boolean;
  connecting: boolean;
  authUrl?: string | null;
  whitelistNotice?: WhitelistNotice | null;
  swiggyDineoutUrl: string;
  onConnect: () => void;
}) {
  if (notConnected) {
    return (
      <ConnectSwiggyCard
        heading="Explore Dineout & campus spots"
        copy="Link Swiggy to browse nearby tables and weekend scenes."
        externalHref={swiggyDineoutUrl}
        externalLabel="Open Dineout ↗"
        connecting={connecting}
        authUrl={authUrl}
        whitelistNotice={whitelistNotice}
        onConnect={onConnect}
      />
    );
  }

  return (
    <>
      <p className="small">Tables &amp; campus scenes nearby</p>
      {venues.length === 0 ? (
        <div className="agent__error" role="status">
          <p className="h3">No tables nearby</p>
          <p className="small">No open spots matched your saved area.</p>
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
        <StatusBanner heading="Live Dineout" action={`${lastToolCall.tool} (${lastToolCall.latencyMs}ms)`} />
      ) : null}
    </>
  );
}
