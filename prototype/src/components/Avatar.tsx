import Icon from './Icon';

type Props = {
  size?: number;
  interactive?: boolean;
  filled?: boolean;
  onClick?: () => void;
  label?: string;
};

/** Coral apple avatar used in the home header, plan and profile. */
export default function Avatar({ size = 38, interactive = false, filled = false, onClick, label }: Props) {
  const content = (
    <span
      className={`avatar ${filled ? 'avatar--filled' : ''}`.trim()}
      style={{ width: size, height: size }}
    >
      <Icon name="apple" size={size * 0.56} strokeWidth={1.6} />
    </span>
  );

  if (!interactive) return content;

  return (
    <button type="button" className="avatar-btn" onClick={onClick} aria-label={label ?? 'Open profile'}>
      {content}
    </button>
  );
}
