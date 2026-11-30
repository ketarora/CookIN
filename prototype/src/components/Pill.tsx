import type { ReactNode } from 'react';

type PillProps = {
  children: ReactNode;
  tone?: 'lime' | 'outline' | 'solid' | 'soft';
  size?: 'md' | 'sm';
  className?: string;
};

/** Small taxonomy/meta chip — used for diets, cuisines and nutrient headers. */
export function Pill({ children, tone = 'lime', size = 'sm', className = '' }: PillProps) {
  return <span className={`pill pill--${tone} pill--${size} ${className}`.trim()}>{children}</span>;
}

type SectionHeadProps = {
  title: string;
  action?: ReactNode;
  className?: string;
};

/** Section title with an optional trailing action (e.g. "+ Add"). */
export function SectionHead({ title, action, className = '' }: SectionHeadProps) {
  return (
    <div className={`section-head ${className}`.trim()}>
      <h2 className="h3">{title}</h2>
      {action}
    </div>
  );
}

type StepperProps = { index: number; total: number };

/** Carousel progress dots. */
export function Stepper({ index, total }: StepperProps) {
  return (
    <div className="dots" role="tablist" aria-label="Onboarding progress">
      {Array.from({ length: total }).map((_, dot) => (
        <span key={dot} className={`dots__dot ${dot === index ? 'is-active' : ''}`.trim()} />
      ))}
    </div>
  );
}
