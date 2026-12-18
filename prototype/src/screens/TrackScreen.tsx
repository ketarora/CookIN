import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../app/store';
import { api } from '../app/api';
import { COMMUNITIES } from '../app/data';
import ArcGauge from '../components/ArcGauge';
import Avatar from '../components/Avatar';
import Btn from '../components/Btn';
import Icon from '../components/Icon';
import Swoosh from '../components/Swoosh';

const MEAL_THUMBS = ['/img/waffles.jpg', '/img/beet-tikki.jpg', '/img/soup.jpg', '/img/bowl-veggie.jpg'];

type DayRecord = { date: string; mealsLogged: number; caloriesConsumed: number; healthy: boolean };

function addDays(iso: string, delta: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + delta);
  return d.toISOString().slice(0, 10);
}

function formatDayLabel(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Track — real persistent daily/weekly cooking tracker connected to /logs and Monthly Calendar. */
export default function TrackScreen() {
  const { state, back, go, logMeal, notify } = useApp();
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [showStreak, setShowStreak] = useState(true);
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [logs, setLogs] = useState<DayRecord[]>([]);
  const [streak, setStreak] = useState(0);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const res = await api.logs(90);
      setLogs(res.logs);
      setStreak(res.streak);
    } catch {
      // Say it out loud instead of showing a silently empty tracker.
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const byDate = useMemo(() => {
    const map = new Map<string, DayRecord>();
    for (const row of logs) map.set(row.date, row);
    return map;
  }, [logs]);

  const currentRecord = byDate.get(selectedDate);
  const mealsCount =
    currentRecord !== undefined
      ? currentRecord.mealsLogged
      : selectedDate === todayIso
        ? state.loggedMeals
        : 0;
  const caloriesConsumed =
    currentRecord !== undefined ? currentRecord.caloriesConsumed : mealsCount * 425;
  const remainingCalories = Math.max(0, 2000 - caloriesConsumed);

  const updateMealsForDay = async (nextCount: number) => {
    const clamped = Math.max(0, Math.min(4, nextCount));
    const nextCalories = clamped * 425;
    setSaving(true);
    // Optimistic update
    setLogs((prev) => {
      const filtered = prev.filter((r) => r.date !== selectedDate);
      return [
        { date: selectedDate, mealsLogged: clamped, caloriesConsumed: nextCalories, healthy: clamped >= 2 },
        ...filtered,
      ];
    });
    if (selectedDate === todayIso) {
      logMeal(clamped);
    } else {
      notify(`Updated ${formatDayLabel(selectedDate)}: ${clamped}/4 meals`, 'success');
    }
    try {
      await api.logMeal(clamped, nextCalories, selectedDate);
      await load();
    } catch {
      /* optimistic update stays visible */
    } finally {
      setSaving(false);
    }
  };

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDays(selectedDate, i - 6);
      const rec = byDate.get(iso);
      const d = new Date(`${iso}T12:00:00`);
      return {
        iso,
        label: d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2),
        meals: rec?.mealsLogged ?? (iso === todayIso ? state.loggedMeals : 0),
      };
    });
  }, [selectedDate, byDate, todayIso, state.loggedMeals]);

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

      <div className="body track">
        <div className="track__profile pad">
          <button type="button" className="topbar__back" onClick={back} aria-label="Go back">
            <Icon name="chevron-left" size={20} />
          </button>
          <Avatar size={54} />
          <div className="track__identity">
            <h1 className="h1">{state.userName}</h1>
            <p className="micro track__communities">
              {streak} day streak ·{' '}
              {COMMUNITIES.filter((c) => state.communities.includes(c.id)).map((c) => (
                <span key={c.id} className="track__dot" aria-hidden="true" />
              ))}
              <button type="button" className="track__edit" onClick={() => go('communities')}>
                edit
              </button>
            </p>
          </div>
        </div>

        {loadError ? (
          <div className="pad">
            <div className="agent__error" role="alert">
              <p className="small">Could not load your saved logs — showing this device only.</p>
              <Btn size="sm" variant="secondary" onClick={() => void load()}>
                Retry
              </Btn>
            </div>
          </div>
        ) : null}

        <div className="pad">
          <div className="segmented segmented--wide" role="tablist" aria-label="Tracking view">
            <button type="button" role="tab" aria-selected className="segmented__item is-active" onClick={() => undefined}>
              Track
            </button>
            <button type="button" role="tab" aria-selected={false} className="segmented__item" onClick={() => go('stocklist')}>
              Stocklist
            </button>
          </div>
        </div>

        <div className="datebar pad">
          <button
            type="button"
            className="datebar__nav"
            aria-label="Previous day"
            onClick={() => setSelectedDate((d) => addDays(d, -1))}
          >
            <Icon name="chevron-left" size={16} />
          </button>
          <span className="datebar__label">
            {formatDayLabel(selectedDate)}
            {selectedDate === todayIso ? ' · Today' : ''}
          </span>
          <button
            type="button"
            className="datebar__nav"
            aria-label="Next day"
            disabled={selectedDate >= todayIso}
            style={{ opacity: selectedDate >= todayIso ? 0.35 : 1 }}
            onClick={() => setSelectedDate((d) => addDays(d, 1))}
          >
            <Icon name="chevron-right" size={16} />
          </button>
        </div>

        {range === 'weekly' ? (
          <div className="pad">
            <div className="logcard" style={{ alignItems: 'stretch', textAlign: 'left', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 className="logcard__title" style={{ margin: 0 }}>7-day cooking rhythm</h2>
                <span className="micro" style={{ color: 'var(--lime-ink)' }}>
                  {weekDays.reduce((s, d) => s + d.meals, 0)} meals cooked
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, alignItems: 'end', height: 112, paddingTop: 10 }}>
                {weekDays.map((day) => {
                  const pct = Math.max(12, Math.round((day.meals / 4) * 100));
                  const healthy = day.meals >= 2;
                  return (
                    <button
                      type="button"
                      key={day.iso}
                      onClick={() => {
                        setSelectedDate(day.iso);
                        setRange('daily');
                      }}
                      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, height: '100%', justifyContent: 'flex-end' }}
                    >
                      <span className="micro" style={{ fontSize: 10 }}>{day.meals}</span>
                      <span
                        style={{
                          width: '100%',
                          height: `${pct}%`,
                          borderRadius: 6,
                          background: day.meals === 0 ? '#e6e3e0' : healthy ? 'var(--lime)' : 'var(--coral)',
                          transition: 'height 0.25s var(--ease)',
                        }}
                      />
                      <span className="micro" style={{ fontSize: 9.5 }}>{day.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="micro" style={{ color: 'var(--muted)' }}>
                Tap any day bar to inspect or log meals. Lime = ≥2 home-cooked meals.
              </p>
            </div>
          </div>
        ) : (
          <div className="pad">
            <div className="logcard">
              <h2 className="logcard__title">Log your home-cooked meals</h2>
              <Swoosh width={250} thickness={5} color="#FC5D4B" />
              <p className="logcard__count">
                You&rsquo;ve logged {mealsCount}/4 meals
                <span className="micro logcard__sub">
                  {mealsCount >= 2 ? 'Healthy home-cooked day ✓' : 'Log 2+ meals to hit your healthy goal'}
                </span>
              </p>
              <div className="logcard__thumbs">
                {MEAL_THUMBS.slice(0, mealsCount).map((thumb, idx) => (
                  <button
                    type="button"
                    key={`${thumb}-${idx}`}
                    disabled={saving}
                    title="Tap to remove meal"
                    onClick={() => void updateMealsForDay(mealsCount - 1)}
                    style={{ position: 'relative', borderRadius: 5, overflow: 'hidden' }}
                  >
                    <img src={thumb} alt="" className="logcard__thumb" />
                  </button>
                ))}
                {Array.from({ length: Math.max(0, 4 - mealsCount) }).map((_, index) => (
                  <button
                    type="button"
                    key={`add-${index}`}
                    disabled={saving}
                    className="logcard__add"
                    onClick={() => void updateMealsForDay(mealsCount + 1)}
                    aria-label="Log a cooked meal"
                  >
                    <Icon name="plus" size={15} strokeWidth={2.4} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="pad section">
          <button type="button" className="calories" onClick={() => go('monthly')}>
            <span className="h3">Calories · {caloriesConsumed} kcal logged</span>
            <Icon name="arrow-right" size={17} />
          </button>
          <div className="calories__gauge">
            <ArcGauge remaining={remainingCalories} total={2000} />
          </div>
          <div className="calories__toggle">
            <button
              type="button"
              className={`toggle ${showStreak ? 'is-on' : ''}`.trim()}
              role="switch"
              aria-checked={showStreak}
              aria-label="Show streak"
              onClick={() => setShowStreak(!showStreak)}
            >
              <span className="toggle__knob" />
            </button>
          </div>
        </div>

        <div className="pad">
          <div className="ranges">
            {(['daily', 'weekly', 'monthly'] as const).map((item) => (
              <button
                type="button"
                key={item}
                className={`range ${range === item ? 'is-active' : ''}`.trim()}
                onClick={() => {
                  if (item === 'monthly') go('monthly');
                  else setRange(item);
                }}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="pad" style={{ paddingBottom: 20, display: 'grid', gap: 8 }}>
          <Btn block variant="secondary" size="sm" onClick={() => go('receipt')}>
            Open monthly savings receipt →
          </Btn>
        </div>
      </div>

      <div className="homebar" />
    </div>
  );
}
