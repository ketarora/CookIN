import { useState } from 'react';
import { useApp } from '../app/store';
import { recipeById } from '../app/data';
import Btn from '../components/Btn';
import Icon from '../components/Icon';
import { Pill } from '../components/Pill';
import ScheduleSheet from '../components/ScheduleSheet';

type Tab = 'ingredients' | 'nutrients';

/** Recipe detail — hero, timing split, ingredients/nutrients, schedule, start cooking. */
export default function RecipeDetailScreen() {
  const { state, back, go, like, startCooking, addToShopping, notify } = useApp();
  const [tab, setTab] = useState<Tab>('ingredients');
  const [servings, setServings] = useState(1);
  const [scheduling, setScheduling] = useState(false);

  const recipe = recipeById(state.activeRecipeId);
  const liked = state.likes[recipe.id] ?? false;
  const missing = state.stock.filter((item) => !item.available).slice(0, 2);
  const totalTime = recipe.prepMinutes + recipe.cookMinutes;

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

      <div className="body recipe">
        <div className="recipe__hero">
          <img src={recipe.image} alt={recipe.title} className="photo" />
          <button type="button" className="round-icon recipe__back" onClick={back} aria-label="Go back">
            <Icon name="chevron-left" size={19} />
          </button>
          <div className="recipe__hero-actions">
            <button
              type="button"
              className="round-icon"
              aria-label="Share recipe"
              onClick={() => notify('Link copied to clipboard')}
            >
              <Icon name="share" size={17} />
            </button>
            <button type="button" className="round-icon" aria-label="Save recipe" onClick={() => notify('Saved to your recipes')}>
              <Icon name="bookmark" size={17} />
            </button>
          </div>
        </div>

        <div className="pad recipe__head">
          <div className="recipe__title-row">
            <h1 className="h1">{recipe.title}</h1>
            <button
              type="button"
              className="heart"
              aria-label={liked ? 'Remove from favourites' : 'Add to favourites'}
              aria-pressed={liked}
              onClick={() => like(recipe.id, !liked)}
            >
              <Icon name={liked ? 'heart-filled' : 'heart'} size={19} />
            </button>
          </div>

          <div className="recipe__tags">
            <Pill tone="outline">{recipe.cuisine}</Pill>
            <Pill tone="outline">{recipe.mealType}</Pill>
            <Pill tone="outline">{recipe.diet[0]}</Pill>
            <Pill tone="outline">Healthy</Pill>
          </div>

          <div className="recipe__times">
            <span className="recipe__time">
              <b className="recipe__time-label">Prep Time</b> {recipe.prepMinutes} min
            </span>
            <span className="recipe__dot" aria-hidden="true" />
            <span className="recipe__time">
              <b className="recipe__time-label">Cook Time</b> {recipe.cookMinutes} min
            </span>
            <button type="button" className="recipe__know" onClick={() => setTab('nutrients')}>
              <Icon name="clock" size={11} />
              {totalTime} min · know more
            </button>
          </div>

          <div className="recipe__actions">
            <Btn variant="secondary" size="sm" onClick={() => setScheduling(true)}>
              Schedule for later
            </Btn>
            <div className="segmented" role="tablist" aria-label="Recipe details">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'ingredients'}
                className={`segmented__item ${tab === 'ingredients' ? 'is-active' : ''}`.trim()}
                onClick={() => setTab('ingredients')}
              >
                Ingredients
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'nutrients'}
                className={`segmented__item ${tab === 'nutrients' ? 'is-active' : ''}`.trim()}
                onClick={() => setTab('nutrients')}
              >
                Nutrients
              </button>
            </div>
          </div>

          <div className="servings">
            <button
              type="button"
              className="servings__btn"
              aria-label="Fewer servings"
              onClick={() => setServings(Math.max(1, servings - 1))}
            >
              <Icon name="minus" size={11} strokeWidth={3} />
            </button>
            <span className="servings__value">
              {servings} Serving{servings > 1 ? 's' : ''}
            </span>
            <button
              type="button"
              className="servings__btn"
              aria-label="More servings"
              onClick={() => setServings(Math.min(6, servings + 1))}
            >
              <Icon name="plus" size={11} strokeWidth={3} />
            </button>
          </div>
        </div>

        {tab === 'ingredients' ? (
          <div className="pad recipe__panel">
            <div className="ingredients">
              {recipe.ingredientGroups.map((group) => (
                <div className="ingredients__group" key={group.heading}>
                  <p className="ingredients__heading">{group.heading}:</p>
                  <ul className="ingredients__list">
                    {group.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="recipe__missing">
              <p className="h3">Add missing ingredients to your shop list</p>
              <div className="missing">
                {missing.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className="missing__tile"
                    onClick={() => addToShopping([item.name])}
                  >
                    <span className="missing__plus">+</span>
                    <span className="missing__name">{item.name}</span>
                  </button>
                ))}
                <button type="button" className="missing__tile missing__tile--ghost" onClick={() => addToShopping(['Rava'])}>
                  <span className="missing__plus">+</span>
                  <span className="missing__name">Rava</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="pad recipe__panel">
            <div className="nutrients">
              <p className="micro nutrients__note">
                Per serving, as calculated for {servings} serving{servings > 1 ? 's' : ''}
              </p>
              <ul className="nutrients__list">
                {recipe.nutrients.map((nutrient) => (
                  <li key={nutrient.label}>
                    <span>{nutrient.label}</span>
                    <span className="nutrients__value">{nutrient.value}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="micro recipe__disclaimer">
              Values are estimates from our nutrition database, not medical advice.
            </p>
          </div>
        )}

        <div className="recipe__blurb-block">
          <p className="small">{recipe.blurb}</p>
        </div>
      </div>

      <div className="dock">
        <Btn block variant="secondary" onClick={() => go('fork')}>
          Cook or order tonight?
        </Btn>
        <Btn block onClick={() => startCooking(recipe.id)}>
          Start Making
        </Btn>
      </div>
      <div className="homebar" />

      {scheduling ? <ScheduleSheet recipeId={recipe.id} onClose={() => setScheduling(false)} /> : null}
    </div>
  );
}
