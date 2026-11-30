type Props = {
  remaining: number;
  total?: number;
  caption?: string;
};

/** Coral calorie ring: coral arc = consumed, grey track = budget left. */
export default function ArcGauge({ remaining, total = 2000, caption }: Props) {
  const radius = 66;
  const circumference = 2 * Math.PI * radius;
  const consumedShare = Math.min(1, Math.max(0, (total - remaining) / total));
  const dash = circumference * consumedShare;

  return (
    <div className="gauge">
      <svg viewBox="0 0 160 160" className="gauge__svg" aria-hidden="true">
        <circle cx="80" cy="80" r={radius} className="gauge__track" />
        <circle
          cx="80"
          cy="80"
          r={radius}
          className="gauge__fill"
          strokeDasharray={`${dash} ${circumference}`}
        />
      </svg>
      <div className="gauge__center">
        <span className="gauge__value">{remaining}</span>
        <span className="gauge__caption">{caption ?? 'calories are remaining'}</span>
      </div>
    </div>
  );
}
