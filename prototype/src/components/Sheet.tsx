import type { ReactNode } from 'react';

type Props = {
  title?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
};

/** Bottom sheet used for fridge scan, scheduling and quick logging. */
export default function Sheet({ title, onClose, children, footer }: Props) {
  return (
    <div className="sheet-layer" role="dialog" aria-modal="true" aria-label={title ?? 'Options'}>
      <button type="button" className="scrim" onClick={onClose} aria-label="Close" />
      <div className="sheet">
        <span className="sheet__grabber" />
        {title ? <h2 className="h2 sheet__title">{title}</h2> : null}
        <div className="sheet__body">{children}</div>
        {footer ? <div className="sheet__footer">{footer}</div> : null}
      </div>
    </div>
  );
}
