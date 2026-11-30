import type { ButtonHTMLAttributes, ReactNode } from 'react';
import Icon, { type IconName } from './Icon';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'lime' | 'ghost' | 'white';
  size?: 'md' | 'sm';
  block?: boolean;
  icon?: IconName;
  iconRight?: IconName;
  children?: ReactNode;
};

/** The single button primitive for every Cook In action. */
export default function Btn({
  variant = 'primary',
  size = 'md',
  block = false,
  icon,
  iconRight,
  children,
  className = '',
  ...rest
}: Props) {
  const classes = [
    'btn',
    `btn--${variant}`,
    size === 'sm' ? 'btn--sm' : '',
    block ? 'btn--block' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type="button" className={classes} {...rest}>
      {icon ? <Icon name={icon} size={size === 'sm' ? 15 : 17} /> : null}
      {children ? <span>{children}</span> : null}
      {iconRight ? <Icon name={iconRight} size={size === 'sm' ? 15 : 17} /> : null}
    </button>
  );
}
