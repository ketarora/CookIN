import { useApp } from '../app/store';
import Btn from '../components/Btn';

/** Brand moment: wordmark, one promise, two clear doors in. */
export default function SplashScreen() {
  const { go } = useApp();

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

      <div className="splash">
        <div className="splash__art" aria-hidden="true">
          <span className="splash__ring" />
          <img className="splash__img" src="/img/beet-tikki.jpg" alt="" />
        </div>

        <div className="splash__copy">
          <p className="splash__logo">
            cook <em>in</em>
          </p>
          <h1 className="display splash__headline">What&rsquo;s in your fridge? Let&rsquo;s cook.</h1>
          <p className="body-text splash__sub">
            Healthy food built around what you already have — in the time you actually have.
          </p>
        </div>

        <div className="splash__actions">
          <Btn block onClick={() => go('carousel')}>
            Get started
          </Btn>
          <button type="button" className="link splash__login" onClick={() => go('login')}>
            I already have an account
          </button>
        </div>
      </div>

      <div className="homebar" />
    </div>
  );
}
