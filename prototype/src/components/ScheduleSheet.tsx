import { useState } from 'react';
import { useApp } from '../app/store';

const DAYS: { value: 'today' | 'tomorrow'; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
];

const SLOTS: { value: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks'; label: string }[] = [
  { value: 'Breakfast', label: '8 am · Breakfast' },
  { value: 'Lunch', label: '1 pm · Lunch' },
  { value: 'Snacks', label: '5 pm · Snacks' },
  { value: 'Dinner', label: '8 pm · Dinner' },
];

type Props = { recipeId: string; onClose: () => void };

/** "Schedule for later" — pick a day and slot, write straight into the plan. */
export default function ScheduleSheet({ recipeId, onClose }: Props) {
  const { schedule } = useApp();
  const [day, setDay] = useState<'today' | 'tomorrow'>('today');
  const [slot, setSlot] = useState<'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks'>('Snacks');

  const commit = () => {
    schedule(recipeId, day, slot);
    onClose();
  };

  return (
    <div className="sheet-layer" role="dialog" aria-modal="true" aria-label="Schedule meal">
      <button type="button" className="scrim" onClick={onClose} aria-label="Close" />
      <div className="sheet schedule">
        <h2 className="h2 schedule__title">Schedule meal for</h2>

        <label className="select">
          <span className="sr-only">Day</span>
          <select value={day} onChange={(event) => setDay(event.target.value as typeof day)}>
            {DAYS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="select">
          <span className="sr-only">Meal slot</span>
          <select value={slot} onChange={(event) => setSlot(event.target.value as typeof slot)}>
            {SLOTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <button type="button" className="btn btn--primary btn--block schedule__cta" onClick={commit}>
          <span aria-hidden="true">+</span>
          <span>Add to meal plan</span>
        </button>
      </div>
    </div>
  );
}
