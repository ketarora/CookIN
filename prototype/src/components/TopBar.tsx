import type { ReactNode } from 'react';
import Icon from './Icon';

type Props = {
  title?: string;
  onBack?: () => void;
  right?: ReactNode;
  center?: boolean;
};

/** Screen header with a back chevron, optional centred title and right slot. */
export default function TopBar({ title, onBack, right, center = false }: Props) {
  return (
    <header className={`topbar ${center ? 'topbar--center' : ''}`.trim()}>
      {onBack ? (
        <button type="button" className="topbar__back" onClick={onBack} aria-label="Go back">
          <Icon name="chevron-left" size={20} />
        </button>
      ) : (
        <span className="topbar__spacer" />
      )}
      {title ? <h1 className="topbar__title">{title}</h1> : <span className="topbar__spacer" />}
      <div className="topbar__right">{right}</div>
    </header>
  );
}
