import { useApp } from '../app/store';
import { PLANS, recipeById } from '../app/data';
import Avatar from '../components/Avatar';
import Btn from '../components/Btn';
import Icon from '../components/Icon';
import Swoosh from '../components/Swoosh';
import TabBar from '../components/TabBar';
import { SectionHead } from '../components/Pill';
import type { PlanEntry } from '../app/types';

/** Meal plan — scheduled resume card, today's slots, and a look at tomorrow. */
export default function MealPlanScreen() {
  const { state, go, openRecipe, startCooking, notify } = useApp();
  const planName = PLANS.find((plan) => plan.id === state.activePlan)?.name ?? '7 day regular balanced';
  const scheduled = state.plan.find((entry) => entry.status === 'scheduled');
  const today = state.plan.filter((entry) => entry.day === 'today');
  const tomorrow = state.plan.filter((entry) => entry.day === 'tomorrow');
  const done = today.filter((entry) => entry.status === 'done').length;

  const renderRow = (entry: PlanEntry) => {
    const recipe = recipeById(entry.recipeId);
    return (
      <div className="meal" key={entry.id}>
        <button type="button" className="meal__main" onClick={() => openRecipe(recipe.id)}>
          <img className="meal__img" src={recipe.image} alt="" />
          <span className="meal__copy">
            <span className="micro meal__slot">{entry.slot}</span>
            <span className="meal__title">{recipe.title}</span>
            <span className="meal__times">
              <b>Prep Time</b> {recipe.prepMinutes} min
              <b>Cook Time</b> {recipe.cookMinutes} min
            </span>
          </span>
        </button>
        {entry.status === 'done' ? (
          <span className="meal__done" aria-label="Cooked">
            <Icon name="check" size={15} strokeWidth={2.6} />
          </span>
        ) : entry.day === 'tomorrow' ? (
          <Btn size="sm" onClick={() => notify(`Meal prep reminder set for ${recipe.title}`)}>
            Start meal prep
          </Btn>
        ) : (
          <button
            type="button"
            className="meal__go"
            aria-label={`Cook ${recipe.title}`}
            onClick={() => startCooking(recipe.id)}
          >
            <Icon name="chevron-right" size={16} />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="scene">
      <div className="statusbar">
        <span>9:41</span>
        <span className="statusbar__right">
          <i className="sig" />
          <i className="wifi" />
          <i className="batt" />
        </span>
      </div>

      <div className="body">
        <header className="home__head pad">
          <h1 className="display">Plan your meal</h1>
          <Avatar interactive label="Profile" onClick={() => go('profile')} />
        </header>

        <div className="pad">
          <button type="button" className="plan-switch" onClick={() => go('planPick')}>
            <span className="plan-switch__check" aria-hidden="true">
              <Icon name="check" size={10} strokeWidth={3.4} />
            </span>
            <span className="plan-switch__name">{planName}</span>
            <Icon name="chevron-right" size={15} />
          </button>
        </div>

        <div className="pad section">
          {scheduled ? (
            <div className="resume">
              <img className="resume__img" src={recipeById(scheduled.recipeId).image} alt="" />
              <div className="resume__body">
                <span className="micro resume__slot">Scheduled for {scheduled.slot}s</span>
                <span className="resume__title">{recipeById(scheduled.recipeId).title}</span>
                <div className="resume__progress-row">
                  <span className="micro resume__time">Time left 10 mins</span>
                  <span className="resume__bar">
                    <span className="resume__bar-fill" />
                  </span>
                </div>
                <Btn size="sm" onClick={() => startCooking(scheduled.recipeId)}>
                  Resume
                </Btn>
              </div>
            </div>
          ) : (
            <div className="resume resume--empty">
              <Swoosh color="#CBF263" width={94} thickness={4} />
              <div>
                <p className="h3">Nothing scheduled right now</p>
                <p className="small">Pick a recipe and hit “Schedule for later”.</p>
              </div>
              <Btn size="sm" variant="secondary" onClick={() => go('discover')}>
                Browse recipes
              </Btn>
            </div>
          )}
        </div>

        <section className="pad section">
          <SectionHead
            title="Today"
            action={
              <Btn size="sm" variant="secondary" icon="plus" onClick={() => go('discover')}>
                Add
              </Btn>
            }
          />
          <div className="meals">{today.map(renderRow)}</div>
          <p className="micro plan__progress">
            {done} of {today.length} meals cooked today · {planName}
          </p>
        </section>

        <section className="pad section">
          <div className="tomorrow">
            <button type="button" className="tomorrow__nav" aria-label="Previous day" onClick={() => notify('Yesterday is read-only')}>
              <Icon name="chevron-left" size={16} />
            </button>
            <span className="tomorrow__label">Tomorrow</span>
            <button type="button" className="tomorrow__nav" aria-label="Next day" onClick={() => notify('Planning further ahead lands in v1.1')}>
              <Icon name="chevron-right" size={16} />
            </button>
          </div>
          <div className="meals">{tomorrow.map(renderRow)}</div>
        </section>
      </div>

      <TabBar active="plan" />
      <div className="homebar" />
    </div>
  );
}
