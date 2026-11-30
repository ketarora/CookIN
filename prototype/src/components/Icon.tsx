import type { CSSProperties, ReactElement } from 'react';

export type IconName =
  | 'home'
  | 'search'
  | 'clipboard'
  | 'grid'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-down'
  | 'plus'
  | 'minus'
  | 'heart'
  | 'heart-filled'
  | 'bookmark'
  | 'share'
  | 'check'
  | 'clock'
  | 'scan'
  | 'star'
  | 'x'
  | 'arrow-right'
  | 'flame'
  | 'book'
  | 'apple'
  | 'camera'
  | 'list'
  | 'trash'
  | 'logout'
  | 'settings'
  | 'bowl'
  | 'leaf';

type Props = {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
};

const paths: Record<IconName, ReactElement> = {
  home: <path d="M3.6 10.4 12 3.6l8.4 6.8V20a.9.9 0 0 1-.9.9h-4.7v-6.1H9.2v6.1H4.5a.9.9 0 0 1-.9-.9z" />,
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.4" />
      <path d="m15.6 15.6 4.4 4.4" />
    </>
  ),
  clipboard: (
    <>
      <path d="M9 4.6H7.4A1.4 1.4 0 0 0 6 6v13.6a1.4 1.4 0 0 0 1.4 1.4h9.2a1.4 1.4 0 0 0 1.4-1.4V6a1.4 1.4 0 0 0-1.4-1.4H15" />
      <rect x="9" y="2.8" width="6" height="3.6" rx="1.1" />
      <path d="M9.4 11h5.2M9.4 14.6h3.4" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="1.6" />
      <rect x="14" y="4" width="6" height="6" rx="1.6" />
      <rect x="4" y="14" width="6" height="6" rx="1.6" />
      <rect x="14" y="14" width="6" height="6" rx="1.6" />
    </>
  ),
  'chevron-left': <path d="M14.6 4.8 7.4 12l7.2 7.2" />,
  'chevron-right': <path d="M9.4 4.8 16.6 12l-7.2 7.2" />,
  'chevron-down': <path d="M4.8 9.4 12 16.6l7.2-7.2" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  heart: <path d="M12 20.2s-7.6-4.6-7.6-9.4a4.4 4.4 0 0 1 7.6-3 4.4 4.4 0 0 1 7.6 3c0 4.8-7.6 9.4-7.6 9.4Z" />,
  'heart-filled': <path d="M12 20.2s-7.6-4.6-7.6-9.4a4.4 4.4 0 0 1 7.6-3 4.4 4.4 0 0 1 7.6 3c0 4.8-7.6 9.4-7.6 9.4Z" fill="currentColor" />,
  bookmark: <path d="M6.2 3.8h11.6v17l-5.8-4.2-5.8 4.2z" />,
  share: <path d="M20.6 3.4 3.8 10.2l6.6 2.4 2.4 6.6z" />,
  check: <path d="M4.6 12.6 9.4 17.4 19.4 6.6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.4V12l3.2 2" />
    </>
  ),
  scan: (
    <>
      <path d="M4 8.6V5.4A1.4 1.4 0 0 1 5.4 4h3.2M15.4 4h3.2A1.4 1.4 0 0 1 20 5.4v3.2M20 15.4v3.2a1.4 1.4 0 0 1-1.4 1.4h-3.2M8.6 20H5.4A1.4 1.4 0 0 1 4 18.6v-3.2" />
      <path d="M4.6 12h14.8" />
    </>
  ),
  star: <path d="m12 2.8 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.6l6.5-.9z" fill="currentColor" stroke="none" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  'arrow-right': <path d="M4.6 12h14.4M13.2 6.2 19 12l-5.8 5.8" />,
  flame: <path d="M12 21c3.6 0 6-2.3 6-5.6 0-4-4.2-5.4-3.4-9.6-2.4.6-4.2 2.4-4.2 4.6 0 1-.6 1.6-1.4 1.6-.9 0-1.4-.8-1.4-1.8C6.4 12 6 13.4 6 15.4 6 18.7 8.4 21 12 21Z" />,
  book: (
    <>
      <path d="M4.4 5.2a2 2 0 0 1 2-2H12v17H6.4a2 2 0 0 0-2 2z" />
      <path d="M19.6 5.2a2 2 0 0 0-2-2H12v17h5.6a2 2 0 0 1 2 2z" />
    </>
  ),
  apple: (
    <>
      <path d="M12 7.4c-1.4-1.5-4-1.6-5.4.2-1.8 2.4-.8 7 1.2 9.6 1 1.3 2 1.6 2.8 1 1-.7 1.8-.7 2.8 0 .8.6 1.8.3 2.8-1 2-2.6 3-7.2 1.2-9.6-1.4-1.8-4-1.7-5.4-.2Z" />
      <path d="M12 7.4c0-1.7.9-3.2 2.6-3.8" />
    </>
  ),
  camera: (
    <>
      <path d="M3.8 8.6h3l1.4-2h7.6l1.4 2h3v10.2H3.8z" />
      <circle cx="12" cy="13" r="3.2" />
    </>
  ),
  list: <path d="M8.4 7h11.4M8.4 12h11.4M8.4 17h11.4M4.4 7h.02M4.4 12h.02M4.4 17h.02" />,
  trash: <path d="M4.8 7.2h14.4M9.4 7.2V4.8h5.2v2.4M6.6 7.2l.9 12h9l.9-12" />,
  logout: <path d="M14.4 4.4H6.2v15.2h8.2M17.8 12H9.4M14.2 8.4 17.8 12l-3.6 3.6" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3.1" />
      <path d="M12 3.4v2.2M12 18.4v2.2M4.9 7.9l1.9 1.1M17.2 15l1.9 1.1M4.9 16.1l1.9-1.1M17.2 9l1.9-1.1" />
    </>
  ),
  bowl: (
    <>
      <path d="M3.6 11.4h16.8c0 4.5-3.8 8.2-8.4 8.2s-8.4-3.7-8.4-8.2Z" />
      <path d="M7.4 8.2c0-1.4 1-2 1-3.2M12 7.8c0-1.4 1-2 1-3.2M16.6 8.2c0-1.4 1-2 1-3.2" />
    </>
  ),
  leaf: <path d="M20 4c-8.4 0-13 3.6-13 9.2 0 2 1 3.8 2.8 4.8C15 15.6 18 11.4 18 11.4S14.6 14 11.4 15.4" />,
};

/** Renders a single 24px-grid line icon from the Cook In icon set. */
export default function Icon({ name, size = 22, strokeWidth = 1.7, className, style }: Props) {
  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}
