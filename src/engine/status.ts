export type Status = 'green' | 'yellow' | 'red' | 'black';

export const GREEN_MAX = 15;
export const YELLOW_MAX = 35;

export function statusOf(wait: number, closed: boolean): Status {
  if (closed) return 'black';
  if (wait < GREEN_MAX) return 'green';
  if (wait <= YELLOW_MAX) return 'yellow';
  return 'red';
}

export const STATUS_LABEL: Record<Status, string> = {
  green: 'Lancar',
  yellow: 'Padat',
  red: 'Overload',
  black: 'Tutup',
};
