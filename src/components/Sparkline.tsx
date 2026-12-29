const WIDTH = 96;
const HEIGHT = 26;
const PAD = 4;

export default function Sparkline({ values, color }: { values: (number | null)[]; color: string }) {
  const known = values.flatMap((value, index) => (value === null ? [] : [{ value, index }]));
  if (known.length < 2) return <span className="block" style={{ height: HEIGHT }} />;

  const min = Math.min(...known.map(({ value }) => value));
  const range = Math.max(...known.map(({ value }) => value)) - min || 1;
  const points = known.map(({ value, index }) => [
    PAD + (index / (values.length - 1)) * (WIDTH - PAD * 2),
    HEIGHT - PAD - ((value - min) / range) * (HEIGHT - PAD * 2),
  ]);
  const [endX, endY] = points[points.length - 1];

  return (
    <svg width={WIDTH} height={HEIGHT} className="ml-auto block" aria-hidden>
      <polyline points={points.join(' ')} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={endX} cy={endY} r="2.5" fill={color} />
    </svg>
  );
}
