import { useState } from 'react';
import { useApp } from '../app/store';
import Btn from '../components/Btn';
import Icon from '../components/Icon';

/** Account creation — three fields, no dark patterns, honest error copy. */
export default function SignupScreen() {
  const { signIn, go, back } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = () => {
    if (name.trim().length < 2) {
      setError('What should we call you?');
      return;
    }
    if (!email.includes('@')) {
      setError('That email does not look right.');
      return;
    }
    if (password.length < 6) {
      setError('Use at least 6 characters for your password.');
      return;
    }
    setError(null);
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      signIn(name.trim().split(' ')[0]);
    }, 650);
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
          <h1 className="display">Create your account</h1>
          <p className="body-text auth__sub">Your fridge scan and logs stay private to you.</p>
        </div>

        <div className="auth__form">
          <label className="input-group">
            <span className="input-group__label">Name</span>
            <input
              className="input"
              autoComplete="given-name"
              placeholder="Isha"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>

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
              autoComplete="new-password"
              placeholder="At least 6 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <div className="auth__actions">
          <Btn block onClick={submit} disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </Btn>
          <p className="micro auth__legal">
            By continuing you agree to our Terms and Privacy Policy. You can delete your account and all
            data at any time from settings.
          </p>
          <p className="small auth__switch">
            Already cooking with us?{' '}
            <button type="button" className="link auth__inline" onClick={() => go('login')}>
              Log in
            </button>
          </p>
        </div>
      </div>

      <div className="homebar" />
    </div>
  );
}
