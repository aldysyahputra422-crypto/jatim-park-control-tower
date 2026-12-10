/** Deterministic hash noise in [0, 1). Same inputs always give the same value. */
export function unit(...parts: number[]): number {
  let h = 0x9e3779b9;
  for (const p of parts) {
    h = Math.imul(h ^ (p | 0), 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return (h >>> 0) / 4294967296;
}

/** Deterministic noise in [-1, 1). */
export function signed(...parts: number[]): number {
  return unit(...parts) * 2 - 1;
}

export function shortCode(prefix: string, ...parts: number[]): string {
  const n = Math.floor(unit(...parts) * 36 ** 4);
  return `${prefix}-${n.toString(36).toUpperCase().padStart(4, '0')}`;
}

export function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h;
}
