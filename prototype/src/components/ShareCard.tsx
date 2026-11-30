import type { Receipt } from '../app/api';
import Btn from './Btn';

type Props = {
  receipt: Receipt;
  monthLabel: string;
  onClose: () => void;
  onSave: () => void;
};

/**
 * Instagram-story proportioned savings summary card (9:16 aspect ratio)
 * designed for students to screenshot or share at month-end.
 */
export default function ShareCard({ receipt, monthLabel, onClose, onSave }: Props) {
  const copySummary = async () => {
    const text = `This ${monthLabel}, I cooked ${receipt.mealsCooked} meals on Cook In × Swiggy and kept ₹${receipt.rupeesSaved.toLocaleString('en-IN')} in my pocket (${receipt.kgFoodSaved} kg food saved).`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard may be restricted in headless contexts */
    }
    onSave();
  };

  return (
    <div className="share-overlay" role="dialog" aria-modal="true" aria-label="Share your month">
      <div className="share-card">
        <div className="share-card__brand">
          <span>
            cook <em>in</em> · swiggy
          </span>
          <span className="share-card__pill">{monthLabel}</span>
        </div>

        <div className="share-card__hero">
          <span className="share-card__kicker">Monthly savings receipt</span>
          <p className="share-card__big">₹{receipt.rupeesSaved.toLocaleString('en-IN')}</p>
          <p className="share-card__copy">
            This month I cooked <strong>{receipt.mealsCooked} meals</strong> instead of ordering impulse
            takeout.
          </p>
        </div>

        <div className="share-card__stats">
          <div className="share-card__stat">
            <b>{receipt.kgFoodSaved} kg</b>
            <span>food not wasted</span>
          </div>
          <div className="share-card__stat">
            <b>{receipt.co2SavedKg} kg</b>
            <span>CO₂ avoided</span>
          </div>
          <div className="share-card__stat">
            <b>{receipt.swiggyOrders}</b>
            <span>Instamart baskets</span>
          </div>
          <div className="share-card__stat">
            <b>{receipt.healthyDays} days</b>
            <span>healthy streak</span>
          </div>
        </div>

        <div className="share-card__foot">Cook in · Then Swiggy the gap</div>
      </div>

      <div className="share-overlay__actions">
        <Btn variant="secondary" onClick={onClose}>
          Close
        </Btn>
        <Btn onClick={() => void copySummary()}>Copy &amp; save</Btn>
      </div>
    </div>
  );
}

