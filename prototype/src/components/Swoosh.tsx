type Props = { color?: string; width?: number; thickness?: number };

/** Hand-drawn smile arc used in the congrats banner and track card. */
export default function Swoosh({ color = '#454545', width = 150, thickness = 4 }: Props) {
  return (
    <svg width={width} height={thickness * 3} viewBox="0 0 150 12" fill="none" aria-hidden="true">
      <path
        d="M3 2.4c10.6 7.6 33.8 9.6 68.4 6.4 20-1.8 44.4-3.8 75.6 0"
        stroke={color}
        strokeWidth={thickness}
        strokeLinecap="round"
      />
    </svg>
  );
}
