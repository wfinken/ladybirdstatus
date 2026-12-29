const integer = new Intl.NumberFormat('en-US');
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 });
const day = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
const fullDay = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export const formatInt = (value: number) => integer.format(value);
export const formatCompact = (value: number) => compact.format(value);
export const formatDay = (time: number) => day.format(time);
export const formatFullDay = (time: number) => fullDay.format(time);

const sign = (value: number) => (value > 0 ? '+' : value < 0 ? '\u2212' : '');
export const formatSigned = (value: number) => sign(value) + integer.format(Math.abs(value));
export const formatSignedCompact = (value: number) => sign(value) + compact.format(Math.abs(value));

export const formatAge = (time: number, now = Date.now()) => relative.format(-Math.floor((now - time) / 86_400_000), 'day');

/** Never rounds an incomplete result up to 100%. */
export function formatPercent(passes: number, total: number, digits = 1): string {
  if (total === 0) return '–';
  if (passes === total) return '100%';
  return `${Math.min((passes / total) * 100, 100 - 10 ** -digits).toFixed(digits)}%`;
}

export function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || 1;
  const rough = span / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((candidate) => candidate >= rough) ?? rough;
  const ticks: number[] = [];
  for (let tick = Math.floor(min / step) * step; tick < max + step; tick += step) ticks.push(Math.round(tick * 1e6) / 1e6);
  return ticks;
}
