import { useEffect } from 'react';
import { useApp } from '../app/store';
import Icon from './Icon';

/** Transient confirmation message pinned above the tab bar. */
export default function Toast() {
  const { state, clearToast } = useApp();
  const { toast } = state;

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(clearToast, 2600);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;

  return (
    <div className={`toast toast--${toast.tone}`} role="status" key={toast.id}>
      <Icon name={toast.tone === 'success' ? 'check' : 'flame'} size={15} strokeWidth={2.2} />
      <span>{toast.message}</span>
    </div>
  );
}
