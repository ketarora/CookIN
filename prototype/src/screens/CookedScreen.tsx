import { useState } from 'react';
import { useApp } from '../app/store';
import { recipeById } from '../app/data';
import Btn from '../components/Btn';
import Icon from '../components/Icon';

/** Post-cook celebration and the two-tap feedback (log + did you like it). */
export default function CookedScreen() {
  const { state, logMeal, like, go } = useApp();
  const recipe = recipeById(state.activeRecipeId);
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  const [logged, setLogged] = useState(false);

  return (
    <div className="scene scene--modal cooked">
      <img className="cooked__bg" src="/img/celebrate.jpg" alt="" />
      <div className="cooked__veil" aria-hidden="true" />
      <div className="cooked__grain" aria-hidden="true" />

      <div className="statusbar statusbar--light">
        <span>9:41</span>
        <span className="statusbar__right">
          <i className="sig" />
          <i className="wifi" />
          <i className="batt" />
        </span>
      </div>

      <div className="cooked__content">
        <p className="cooked__kicker">Cooked!</p>

        <div className="cooked__star">
          <Icon name="star" size={44} />
        </div>

        <h1 className="cooked__headline">
          Yay! You&rsquo;re one step
          <br />
          forward to your goal!
        </h1>
        <p className="cooked__dish">{recipe.title}</p>

        <div className="cooked__actions">
          <Btn
            variant="white"
            block
            onClick={() => {
              logMeal();
              setLogged(true);
            }}
            disabled={logged}
          >
            {logged ? 'Progress logged ✓' : 'Log your Progress'}
          </Btn>

          <div className="cooked__liked">
            <span>{answer ? 'Thanks for telling us' : 'Did you like it?'}</span>
            {answer ? (
              <span className="cooked__answer">{answer === 'yes' ? 'Loved it' : 'Not for me'}</span>
            ) : (
              <span className="cooked__choice">
                <button
                  type="button"
                  onClick={() => {
                    like(recipe.id, true);
                    setAnswer('yes');
                  }}
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    like(recipe.id, false);
                    setAnswer('no');
                  }}
                >
                  No
                </button>
              </span>
            )}
          </div>

          <button type="button" className="cooked__exit" onClick={() => go('home')}>
            Back to home
          </button>
        </div>
      </div>

      <div className="homebar homebar--light" />
    </div>
  );
}
