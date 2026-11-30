import { useState } from 'react';
import { useApp } from '../app/store';
import { COMMUNITIES } from '../app/data';
import Btn from '../components/Btn';
import Icon from '../components/Icon';

/** Multi-select community step — skippable, never a commitment wall. */
export default function CommunitiesScreen() {
  const { state, go, back, setCommunities } = useApp();
  const [selected, setSelected] = useState<string[]>(state.communities);

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const next = () => {
    setCommunities(selected);
    go('planPick');
  };

  return (
    <div className="scene scene--modal">
      <div className="statusbar">
        <span>9:41</span>
        <span className="statusbar__right">
          <i className="sig" />
          <i className="wifi" />
          <i className="batt" />
        </span>
      </div>

      <header className="authbar">
        <button type="button" className="topbar__back" onClick={back} aria-label="Go back">
          <Icon name="chevron-left" size={20} />
        </button>
      </header>

      <div className="chooser">
        <header className="chooser__head">
          <h1 className="h1">Join some communities!</h1>
          <p className="small chooser__sub">You can also select none, or add them later from settings.</p>
        </header>

        <div className="checklist">
          {COMMUNITIES.map((community) => {
            const checked = selected.includes(community.id);
            return (
              <button
                type="button"
                key={community.id}
                className={`checkrow ${checked ? 'is-checked' : ''}`.trim()}
                onClick={() => toggle(community.id)}
                role="checkbox"
                aria-checked={checked}
              >
                <span className="checkrow__mark">
                  <Icon name="check" size={12} strokeWidth={3} />
                </span>
                <span className="checkrow__label">
                  <span className="checkrow__name">{community.name}</span>
                  <span className="micro checkrow__meta">{community.people} cooking this</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="chooser__actions">
          <p className="micro chooser__count">
            {selected.length === 0 ? 'None selected — that is fine too' : `${selected.length} selected`}
          </p>
          <Btn block onClick={next}>
            Next
          </Btn>
          <button type="button" className="link chooser__skip" onClick={() => go('planPick')}>
            Skip for now
          </button>
        </div>
      </div>

      <div className="homebar" />
    </div>
  );
}
