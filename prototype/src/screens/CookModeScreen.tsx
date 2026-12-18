import { useEffect, useState } from 'react';
import { useApp } from '../app/store';
import { recipeById } from '../app/data';
import Btn from '../components/Btn';
import Icon from '../components/Icon';

/** Cook mode — one step at a time, optional audio, offline-safe by design. */
export default function CookModeScreen() {
  const { state, back, setStep, finishCooking } = useApp();
  const [audio, setAudio] = useState(false);
  const recipe = recipeById(state.activeRecipeId);
  const total = recipe.steps.length;
  const index = Math.min(Math.max(state.cookStep, 1), total);
  const step = recipe.steps[index - 1];
  const isLast = index === total;
  const speechOk = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Hands-free cooking: narrate the current step when the toggle is on.
  useEffect(() => {
    if (!audio || !speechOk) return;
    const utterance = new SpeechSynthesisUtterance(`${step.title}. ${step.body.join('. ')}`);
    utterance.lang = 'en-IN';
    utterance.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    return () => window.speechSynthesis.cancel();
  }, [audio, speechOk, step]);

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

      <header className="cook__bar">
        <button type="button" className="topbar__back" onClick={back} aria-label="Leave cook mode">
          <Icon name="chevron-left" size={20} />
        </button>
        <h1 className="cook__title">
          Step {index}/{total} : {step.title}
        </h1>
      </header>

      <div className="cook__progress" aria-hidden="true">
        <span style={{ width: `${(index / total) * 100}%` }} />
      </div>

      <div className="body cook">
        <div className="cook__media">
          <img
            src={index === total ? '/img/beet-tawa.jpg' : recipe.image}
            alt={`Step ${index}: ${step.title}`}
            className="photo"
          />
        </div>

        <div className="cook__audio-row pad">
          <span className="cook__audio-label">Audio</span>
          <button
            type="button"
            className={`toggle ${audio ? 'is-on' : ''}`.trim()}
            role="switch"
            aria-checked={audio}
            aria-label="Audio narration"
            disabled={!speechOk}
            onClick={() => setAudio(!audio)}
          >
            <span className="toggle__knob" />
          </button>
          <span className="micro cook__audio-hint">
            {!speechOk
              ? 'Audio narration is not supported in this browser'
              : audio
                ? 'Reading the step aloud'
                : 'Hands-free narration'}
          </span>
        </div>

        <ol className="cook__steps pad">
          {step.body.map((line, position) => (
            <li key={line}>
              <span className="cook__step-num">{position + 1}.</span>
              <span>{line}</span>
            </li>
          ))}
        </ol>

        {recipe.proTip && isLast ? (
          <div className="protip pad">
            <span className="protip__label">PRO TIP</span>
            <p className="protip__text">{recipe.proTip}</p>
          </div>
        ) : null}

        <p className="micro cook__offline pad">
          <Icon name="check" size={11} strokeWidth={3} /> This step works offline — everything is already on
          your phone.
        </p>
      </div>

      <div className="dock">
        {index > 1 ? (
          <Btn variant="secondary" onClick={() => setStep(index - 1)} aria-label="Previous step">
            Back
          </Btn>
        ) : null}
        <Btn block={index === 1} onClick={() => (isLast ? finishCooking() : setStep(index + 1))}>
          {isLast ? 'Finish Recipe' : 'Next step'}
        </Btn>
      </div>
      <div className="homebar" />
    </div>
  );
}
