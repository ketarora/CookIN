import type { CartBill, OrderResult } from '../../app/api';
import type { Scene } from '../../app/types';
import Btn from '../Btn';
import Sheet from '../Sheet';
import TopBar from '../TopBar';

export type VenueOption = {
  id: string;
  name: string;
  subtitle: string;
  etaOrSlot: string;
  price: number;
};

type ConfirmProps = {
  confirming: 'instamart' | 'food' | null;
  bill: CartBill | null;
  selectedVenue: VenueOption | null;
  placing: boolean;
  onClose: () => void;
  onConfirm: (kind: 'instamart' | 'food') => void;
};

/** Pre-order confirmation sheet; nothing on Swiggy is placed on a single tap. */
export function CartConfirmModal({
  confirming,
  bill,
  selectedVenue,
  placing,
  onClose,
  onConfirm,
}: ConfirmProps) {
  if (!confirming) return null;
  const subtotal = confirming === 'instamart' ? (bill?.subtotal ?? 0) : (selectedVenue?.price ?? 0);
  const fees = confirming === 'instamart' ? (bill?.deliveryFee ?? 0) + (bill?.handlingFee ?? 0) : 0;
  const total = confirming === 'instamart' ? (bill?.total ?? 0) : (selectedVenue?.price ?? 0);

  return (
    <Sheet
      title={confirming === 'instamart' ? 'Confirm Instamart order' : 'Confirm food order'}
      onClose={onClose}
    >
      <p className="small">
        {confirming === 'instamart'
          ? `This places a live order for ${bill?.items.length ?? 0} item(s) on your connected Swiggy account.`
          : `This places a live order with ${selectedVenue?.name ?? 'the selected restaurant'} on your connected Swiggy account.`}
      </p>
      <div className="cart__bill" style={{ marginTop: 10 }}>
        <div><span>Item total</span><span>₹{subtotal}</span></div>
        <div><span>Delivery + handling</span><span>₹{fees}</span></div>
        <div className="cart__total"><span>To pay</span><span>₹{total}</span></div>
      </div>
      <p className="micro" style={{ marginTop: 8, color: 'var(--muted)' }}>
        Cash on delivery. You can revise this before it is dispatched.
      </p>
      <div
        className="dock"
        style={{ position: 'static', padding: '14px 0 0', boxShadow: 'none', background: 'transparent' }}
      >
        <Btn
          block
          disabled={placing}
          onClick={() => {
            const kind = confirming;
            onClose();
            onConfirm(kind);
          }}
        >
          {placing ? 'Placing order…' : 'Place order'}
        </Btn>
        <button type="button" className="agent__alt" onClick={onClose}>
          Not yet
        </button>
      </div>
    </Sheet>
  );
}

type ReceiptProps = {
  order: OrderResult & { kind: 'instamart' | 'food' };
  onGo: (scene: Scene) => void;
  onLogAndTrack: () => void;
};

/** Post-checkout screen showing live ETA, order reference, and MCP call trace. */
export function CartOrderReceipt({ order, onGo, onLogAndTrack }: ReceiptProps) {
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
      <TopBar title="Order placed" onBack={() => onGo('home')} />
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
            <Btn block onClick={() => onGo('cook')}>
              Start cooking
            </Btn>
            <button type="button" className="agent__alt" onClick={() => onGo('home')}>
              Back to home
            </button>
          </>
        ) : (
          <>
            <Btn block onClick={onLogAndTrack}>
              Log dinner &amp; open Tracker
            </Btn>
            <button type="button" className="agent__alt" onClick={() => onGo('home')}>
              Back to home
            </button>
          </>
        )}
      </div>
      <div className="homebar" />
    </div>
  );
}

