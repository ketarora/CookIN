import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../app/store';
import { api } from '../app/api';
import Btn from '../components/Btn';
import Icon from '../components/Icon';
import Sheet from '../components/Sheet';
import TopBar from '../components/TopBar';

const DAY_IMAGES = ['/img/waffles.jpg', '/img/beet-tikki.jpg', '/img/soup.jpg', '/img/bowl-veggie.jpg', '/img/salad-dark.jpg'];

type LogMap = Map<string, { mealsLogged: number; caloriesConsumed: number; healthy: boolean }>;

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
}

function daysInMonth(ym: string): number {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/** Monthly log — real interactive calendar backed by SQLite /logs; tap any day to log or edit meals. */
export default function MonthlyScreen() {
  const { back, go, notify } = useApp();
  const [currentYm] = useState(() => new Date().toISOString().slice(0, 7));
  const [ym, setYm] = useState(currentYm);
  const [logMap, setLogMap] = useState<LogMap>(new Map());
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.logs(120);
      const next: LogMap = new Map();
      for (const row of res.logs) next.set(row.date, row);
      setLogMap(next);
    } catch {
      /* offline fallback keeps empty grid editable */
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const days = useMemo(() => {
    const count = daysInMonth(ym);
    return Array.from({ length: count }, (_, idx) => {
      const day = idx + 1;
      const iso = `${ym}-${String(day).padStart(2, '0')}`;
      const rec = logMap.get(iso);
      const meals = rec?.mealsLogged ?? 0;
      const healthy = rec ? rec.healthy : false;
      const photo = meals > 0 ? DAY_IMAGES[day % DAY_IMAGES.length] : null;
      return { day, iso, meals, healthy, photo };
    });
  }, [ym, logMap]);

  const healthyDays = days.filter((d) => d.healthy).length;
  const loggedDays = days.filter((d) => d.meals > 0).length;
  const rate = days.length ? Math.round((healthyDays / days.length) * 100) : 0;

  const saveDayMeals = async (meals: number) => {
    if (!editingDate) return;
    setSaving(true);
    const iso = editingDate;
    setLogMap((prev) => {
      const copy = new Map(prev);
      copy.set(iso, { mealsLogged: meals, caloriesConsumed: meals * 425, healthy: meals >= 2 });
      return copy;
    });
    try {
      await api.logMeal(meals, meals * 425, iso);
      notify(`${iso}: saved ${meals} cooked meals`, 'success');
      await load();
    } catch {
      notify(`Updated ${iso} locally`, 'info');
    } finally {
      setSaving(false);
      setEditingDate(null);
    }
  };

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

      <TopBar title="Monthly Log" onBack={back} />

      <div className="body">
        <div className="pad">
          <div className="month__bar">
            <button
              type="button"
              className="month__nav"
              aria-label="Previous month"
              onClick={() => setYm((m) => shiftMonth(m, -1))}
            >
              <Icon name="chevron-left" size={16} />
            </button>
            <span className="month__label">{monthLabel(ym)}</span>
            <button
              type="button"
              className="month__nav"
              aria-label="Next month"
              disabled={ym >= currentYm}
              style={{ opacity: ym >= currentYm ? 0.35 : 1 }}
              onClick={() => setYm((m) => shiftMonth(m, 1))}
            >
              <Icon name="chevron-right" size={16} />
            </button>
          </div>
        </div>

        <div className="pad">
          <div className="heat">
            {days.map((d) => {
              const partial = d.meals === 1;
              return (
                <button
                  type="button"
                  key={d.iso}
                  className={`heat__day ${d.photo ? 'has-photo' : ''} ${d.healthy ? 'is-healthy' : ''}`.trim()}
                  style={
                    partial
                      ? { boxShadow: 'inset 0 0 0 2px #a41f14' }
                      : undefined
                  }
                  aria-label={`${d.iso} — ${d.meals} meals`}
                  onClick={() => setEditingDate(d.iso)}
                >
                  {d.photo ? (
                    <>
                      <img src={d.photo} alt="" className="heat__img" />
                      <span
                        style={{
                          position: 'absolute',
                          bottom: 3,
                          right: 3,
                          background: 'rgba(29,27,26,.78)',
                          color: '#fff',
                          fontSize: 9,
                          fontWeight: 800,
                          padding: '1px 4px',
                          borderRadius: 4,
                        }}
                      >
                        {d.meals}
                      </span>
                    </>
                  ) : (
                    <span className="heat__empty">{d.day}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pad legend">
          <span className="legend__item">
            <span className="legend__swatch legend__swatch--bad" />
            1 meal / takeout
          </span>
          <span className="legend__item">
            <span className="legend__swatch legend__swatch--good" />
            2+ cooked (Healthy)
          </span>
          <span className="legend__item legend__item--right">
            <span className="legend__swatch legend__swatch--none" />
            Not logged
          </span>
        </div>

        <div className="pad section" style={{ paddingBottom: 18 }}>
          <div className="month__stats">
            <div>
              <span className="month__stat">{healthyDays}</span>
              <span className="micro">healthy days</span>
            </div>
            <div>
              <span className="month__stat">{loggedDays}</span>
              <span className="micro">days logged</span>
            </div>
            <div>
              <span className="month__stat">{rate}%</span>
              <span className="micro">of month</span>
            </div>
          </div>
          <p className="small month__hint">
            Tap any date square to log or edit cooked meals. Every logged meal automatically updates your monthly savings receipt.
          </p>
        </div>
      </div>

      <div className="dock">
        <Btn block onClick={() => go('receipt')}>
          See this month&apos;s savings receipt
        </Btn>
      </div>
      <div className="homebar" />

      {editingDate ? (
        <Sheet title={`Log meals · ${editingDate}`} onClose={() => setEditingDate(null)}>
          <p className="small">How many home-cooked meals did you make on this day?</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginTop: 8 }}>
            {[0, 1, 2, 3, 4].map((count) => {
              const existing = logMap.get(editingDate)?.mealsLogged ?? 0;
              const active = existing === count;
              return (
                <button
                  key={count}
                  type="button"
                  disabled={saving}
                  onClick={() => void saveDayMeals(count)}
                  style={{
                    height: 44,
                    borderRadius: 10,
                    fontWeight: 800,
                    fontSize: 14,
                    background: active ? 'var(--coral)' : count >= 2 ? 'var(--lime-wash)' : 'var(--surface)',
                    color: active ? '#fff' : count >= 2 ? 'var(--lime-ink)' : 'var(--text-strong)',
                    boxShadow: active ? 'none' : 'inset 0 0 0 1px var(--hair-strong)',
                  }}
                >
                  {count}
                </button>
              );
            })}
          </div>
          <p className="micro" style={{ marginTop: 6, color: 'var(--muted)' }}>
            0 = ordered/skipped · 2+ = counts as a healthy day (saves ₹180/meal on receipt)
          </p>
        </Sheet>
      ) : null}
    </div>
  );
}
