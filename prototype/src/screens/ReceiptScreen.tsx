import { useCallback, useEffect, useState } from 'react';
import { useApp } from '../app/store';
import { api, type Receipt } from '../app/api';
import Btn from '../components/Btn';
import ShareCard from '../components/ShareCard';
import TopBar from '../components/TopBar';

type Phase = 'loading' | 'ready' | 'error';

/** Smooth integer count-up over ~450ms for hero receipt stats. */
function useCountUp(target: number, active: boolean, decimals = 0): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const start = performance.now();
    const duration = 300;
    const factor = 10 ** decimals;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      const raw = target * eased;
      setValue(Math.round(raw * factor) / factor);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // requestAnimationFrame is paused in background or occluded windows, which
    // would leave the receipt reading zero. Land on the real number regardless.
    const settle = window.setTimeout(() => setValue(Math.round(target * factor) / factor), duration + 80);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
    };
  }, [target, active, decimals]);

  return value;
}

/**
 * The monthly receipt: money kept and food not thrown away. This is the
 * retention artefact — a shareable proof that cooking paid off.
 */
export default function ReceiptScreen() {
  const { back, notify } = useApp();
  const [phase, setPhase] = useState<Phase>('loading');
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState('');
  const [sharing, setSharing] = useState(false);

  const load = useCallback(async () => {
    setPhase('loading');
    try {
      setReceipt(await api.receipt());
      setPhase('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build your receipt');
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const ready = phase === 'ready' && receipt !== null;
  const savedDisplay = useCountUp(receipt?.rupeesSaved ?? 0, ready, 0);
  const mealsDisplay = useCountUp(receipt?.mealsCooked ?? 0, ready, 0);
  const foodDisplay = useCountUp(receipt?.kgFoodSaved ?? 0, ready, 1);
  const co2Display = useCountUp(receipt?.co2SavedKg ?? 0, ready, 1);
  const daysDisplay = useCountUp(receipt?.healthyDays ?? 0, ready, 0);

  const monthLabel = receipt
    ? new Date(`${receipt.month}-01T00:00:00`).toLocaleString('en-IN', { month: 'long', year: 'numeric' })
    : '';

  const deliveryBaseline = (receipt?.mealsCooked ?? 0) * 240;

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
      <TopBar title="Your receipt" onBack={back} />

      <div className="body pad receipt">
        {phase === 'loading' ? (
          <div className="agent__skeleton">
            <span className="agent__pulse" />
            <p className="small">Adding up the month…</p>
            <div className="agent__bar" />
            <div className="agent__bar agent__bar--short" />
          </div>
        ) : null}

        {phase === 'error' ? (
          <div className="agent__error" role="alert">
            <p className="h3">Receipt unavailable</p>
            <p className="small">{error}</p>
            <Btn size="sm" variant="secondary" onClick={() => void load()}>
              Retry
            </Btn>
          </div>
        ) : null}

        {ready && receipt ? (
          <>
            <p className="micro receipt__month">{monthLabel.toUpperCase()}</p>
            <div className="receipt__hero">
              <p className="receipt__amount">₹{savedDisplay.toLocaleString('en-IN')}</p>
              <p className="small">kept in your pocket by cooking instead of ordering</p>
            </div>

            <div className="receipt__compare">
              <span>vs ordering every meal (~₹{deliveryBaseline.toLocaleString('en-IN')})</span>
              <b>₹{receipt.rupeesSaved.toLocaleString('en-IN')} saved</b>
            </div>

            <div className="receipt__grid">
              <div className="receipt__cell">
                <b>{mealsDisplay}</b>
                <span>meals cooked</span>
              </div>
              <div className="receipt__cell">
                <b>{foodDisplay} kg</b>
                <span>food not wasted</span>
              </div>
              <div className="receipt__cell">
                <b>{co2Display} kg</b>
                <span>CO₂ avoided</span>
              </div>
              <div className="receipt__cell">
                <b>{daysDisplay}</b>
                <span>healthy days</span>
              </div>
            </div>

            <div className="receipt__row">
              <span>Instamart orders this month</span>
              <b>{receipt.swiggyOrders}</b>
            </div>
            <div className="receipt__row">
              <span>Deliveries replaced by a cooked meal</span>
              <b>{receipt.deliveriesAvoided}</b>
            </div>

            <p className="micro receipt__note">
              Every cooked meal still starts with a Swiggy basket — the savings are real,
              and so is the grocery order behind them.
            </p>
          </>
        ) : null}
      </div>

      {ready ? (
        <div className="dock">
          <Btn block onClick={() => setSharing(true)} icon="share">
            Share your month
          </Btn>
        </div>
      ) : null}
      <div className="homebar" />

      {sharing && receipt ? (
        <ShareCard
          receipt={receipt}
          monthLabel={monthLabel}
          onClose={() => setSharing(false)}
          onSave={() => {
            setSharing(false);
            notify('Summary copied — ready to share', 'success');
          }}
        />
      ) : null}
    </div>
  );
}
