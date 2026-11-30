import { useState } from 'react';
import { useApp } from '../app/store';
import Btn from '../components/Btn';
import Icon from '../components/Icon';

/** Returning-user sign in. Client validation only; the API validates again. */
export default function LoginScreen() {
  const { signIn, go, back } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = () => {
    if (!email.includes('@')) {
      setError('Enter the email you signed up with.');
      return;
    }
    if (password.length < 6) {
      setError('Passwords are at least 6 characters.');
      return;
    }
    setError(null);
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      signIn();
    }, 550);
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

      <div className="auth">
        <div className="auth__head">
          <p className="auth__logo">
            cook <em>in</em>
          </p>
          <h1 className="display">Welcome back</h1>
          <p className="body-text auth__sub">Log in to pick up your plan where you left it.</p>
        </div>

        <div className="auth__form">
          <label className="input-group">
            <span className="input-group__label">Email</span>
            <input
              className="input"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          <label className="input-group">
            <span className="input-group__label">Password</span>
            <input
              className="input"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <button type="button" className="link auth__forgot">
            Forgot password?
          </button>
        </div>

        <div className="auth__actions">
          <Btn block onClick={submit} disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
          </Btn>
          <p className="small auth__switch">
            New here?{' '}
            <button type="button" className="link auth__inline" onClick={() => go('signup')}>
              Create an account
            </button>
          </p>
        </div>
      </div>

      <div className="homebar" />
    </div>
  );
}
