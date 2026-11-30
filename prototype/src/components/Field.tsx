import Icon, { type IconName } from './Icon';

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: IconName;
  ariaLabel: string;
};

/** Coral-hairline search/entry field from the home and discover screens. */
export default function Field({ value, onChange, placeholder, icon = 'search', ariaLabel }: Props) {
  return (
    <label className="field">
      <Icon name={icon} size={16} className="field__icon" />
      <input
        className="field__input"
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
