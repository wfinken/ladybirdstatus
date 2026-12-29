import type { KeyboardEvent } from 'react';

/** Arrow-key equivalent of moving the pointer across a chart. */
export function stepWithKeys(event: KeyboardEvent, active: number | null, count: number, set: (index: number | null) => void) {
  const last = count - 1;
  const next: Record<string, number | null> = {
    ArrowLeft: active === null ? last : Math.max(0, active - 1),
    ArrowRight: active === null ? 0 : Math.min(last, active + 1),
    Home: 0,
    End: last,
    Escape: null,
  };
  if (event.key in next) {
    event.preventDefault();
    set(next[event.key]);
  }
}

/** Evenly spaced label positions that always include the newest run. */
export function labelIndexes(count: number, width: number): number[] {
  const step = Math.max(1, Math.ceil(count / Math.max(2, Math.floor(width / 90))));
  const indexes: number[] = [];
  for (let index = count - 1; index >= 0; index -= step) indexes.push(index);
  return indexes;
}
