import { useEffect, useRef, useState } from 'react';
import { useApp } from '../app/store';
import { recipeById } from '../app/data';
import Btn from '../components/Btn';
import Icon from '../components/Icon';

type SpeechRecInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecCtor = new () => SpeechRecInstance;

function getSpeechRecognition(): SpeechRecCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecCtor;
    webkitSpeechRecognition?: SpeechRecCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Cook mode — step-by-step guidance with hands-free narration, voice commands, and auto-advance. */
export default function CookModeScreen() {
  const { state, back, setStep, finishCooking } = useApp();
  const [audio, setAudio] = useState(false);
  const [autoNext, setAutoNext] = useState(false);
  const [speakTick, setSpeakTick] = useState(0);
  const [voiceState, setVoiceState] = useState<'idle' | 'speaking' | 'listening' | 'advancing' | 'denied'>('idle');

  const recipe = recipeById(state.activeRecipeId);
  const total = recipe.steps.length;
  const index = Math.min(Math.max(state.cookStep, 1), total);
  const step = recipe.steps[index - 1];
  const isLast = index === total;
  const speechOk = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const voiceOk = getSpeechRecognition() !== null;

  const actionsRef = useRef({ index, isLast, setStep, finishCooking });
  actionsRef.current = { index, isLast, setStep, finishCooking };

  // Narrates the current step, then either auto-advances or listens for "next / back / repeat".
  useEffect(() => {
    if (!audio || !speechOk) {
      setVoiceState('idle');
      return;
    }

    let cancelled = false;
    let timer: number | undefined;
    let rec: SpeechRecInstance | null = null;

    const stopRec = () => {
      if (!rec) return;
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.stop();
      } catch {
        /* ignore stop race */
      }
      rec = null;
    };

    const startListening = () => {
      const Ctor = getSpeechRecognition();
      if (!Ctor || cancelled) {
        if (!cancelled) setVoiceState('idle');
        return;
      }
      stopRec();
      try {
        rec = new Ctor();
        rec.lang = 'en-IN';
        rec.interimResults = false;
        rec.continuous = false;
        setVoiceState('listening');

        rec.onresult = (ev) => {
          const text = ev.results?.[0]?.[0]?.transcript ?? '';
          const cur = actionsRef.current;
          if (/\b(next|forward|continue|aage|agla)\b/i.test(text)) {
            stopRec();
            if (cur.isLast) cur.finishCooking();
            else cur.setStep(cur.index + 1);
            return;
          }
          if (/\b(back|previous|prev|peeche|pichla)\b/i.test(text)) {
            stopRec();
            if (cur.index > 1) cur.setStep(cur.index - 1);
            return;
          }
          if (/\b(repeat|again|replay|dobara)\b/i.test(text)) {
            stopRec();
            setSpeakTick((t) => t + 1);
            return;
          }
          if (/\b(finish|done|complete)\b/i.test(text) && cur.isLast) {
            stopRec();
            cur.finishCooking();
          }
        };

        rec.onerror = (ev) => {
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
            setVoiceState('denied');
            stopRec();
          }
        };

        rec.onend = () => {
          if (!cancelled && rec) {
            timer = window.setTimeout(() => {
              if (!cancelled) startListening();
            }, 250);
          }
        };

        rec.start();
      } catch {
        setVoiceState('idle');
      }
    };

    window.speechSynthesis.cancel();
    setVoiceState('speaking');
    const utterance = new SpeechSynthesisUtterance(`Step ${index}. ${step.title}. ${step.body.join('. ')}`);
    utterance.lang = 'en-IN';
    utterance.rate = 0.95;

    utterance.onend = () => {
      if (cancelled) return;
      if (autoNext) {
        if (!actionsRef.current.isLast) {
          setVoiceState('advancing');
          timer = window.setTimeout(() => {
            if (!cancelled) actionsRef.current.setStep(actionsRef.current.index + 1);
          }, 2500);
        } else {
          setVoiceState('idle');
        }
        return;
      }
      if (voiceOk) startListening();
      else setVoiceState('idle');
    };

    window.speechSynthesis.speak(utterance);

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      window.speechSynthesis.cancel();
      stopRec();
    };
  }, [audio, autoNext, speakTick, speechOk, voiceOk, index, step]);

  const audioHint = !speechOk
    ? 'Audio unavailable in this browser'
    : !audio
      ? voiceOk
        ? 'Audio · say "Next" when hands are busy'
        : 'Read steps aloud'
      : voiceState === 'advancing'
        ? 'Next step in 2s…'
        : voiceState === 'listening'
          ? 'Say "Next", "Back", or "Repeat"'
          : voiceState === 'denied'
            ? 'Mic off — use Auto or tap Next'
            : autoNext
              ? 'Auto-advancing after read'
              : 'Reading step…';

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
          <span className="micro cook__audio-hint">{audioHint}</span>
          {audio ? (
            <>
              <button
                type="button"
                className="cook__chip"
                onClick={() => setSpeakTick((t) => t + 1)}
              >
                Repeat
              </button>
              {!isLast ? (
                <button
                  type="button"
                  className={`cook__chip ${autoNext ? 'is-on' : ''}`.trim()}
                  aria-pressed={autoNext}
                  onClick={() => setAutoNext((v) => !v)}
                >
                  Auto
                </button>
              ) : null}
            </>
          ) : null}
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
            <span className="protip__label">Tip</span>
            <p className="protip__text">{recipe.proTip}</p>
          </div>
        ) : null}

        <p className="micro cook__offline pad">
          <Icon name="check" size={11} strokeWidth={3} /> Available offline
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
