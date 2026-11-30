import { useState } from 'react';
import { useApp } from '../app/store';
import { PLANS } from '../app/data';
import Btn from '../components/Btn';
import Icon from '../components/Icon';

/** Starter-plan picker. Single choice, skippable. */
export default function PlanPickScreen() {
  const { state, setPlan, go, back } = useApp();
  const [choice, setChoice] = useState<string>(state.activePlan);

  const next = () => {
    setPlan(choice);
    go('signup');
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
          <h1 className="h1">Find the perfect plan!</h1>
          <p className="small chooser__sub">Get a kickstart to healthy eating</p>
        </header>

        <div className="checklist checklist--tiles">
          {PLANS.map((plan) => {
            const checked = choice === plan.id;
            return (
              <button
                type="button"
                key={plan.id}
                className={`checkrow checkrow--tile ${checked ? 'is-checked' : ''}`.trim()}
                onClick={() => setChoice(plan.id)}
                role="radio"
                aria-checked={checked}
              >
                <img className="checkrow__thumb" src={plan.image} alt="" />
                <span className="checkrow__label">
                  <span className="checkrow__name">{plan.name}</span>
                </span>
                <span className="checkrow__box">
                  {checked ? <Icon name="check" size={12} strokeWidth={3} /> : null}
                </span>
              </button>
            );
          })}
        </div>

        <div className="chooser__actions">
          <Btn block onClick={next}>
            Next
          </Btn>
          <button type="button" className="link chooser__skip" onClick={() => go('signup')}>
            Skip for now
          </button>
        </div>
      </div>

      <div className="homebar" />
    </div>
  );
}
