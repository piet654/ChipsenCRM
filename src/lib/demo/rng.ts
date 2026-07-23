// Tiny deterministic PRNG (mulberry32) — same seed always produces the same
// sequence, so demo data is stable across server restarts/deploys instead
// of reshuffling on every request.
function mulberry32(seed: number) {
  let a = seed;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(20260723);

export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(random() * arr.length)];
}

export function pickWeighted<T>(entries: readonly (readonly [T, number])[]): T {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = random() * total;
  for (const [value, weight] of entries) {
    r -= weight;
    if (r <= 0) return value;
  }
  return entries[entries.length - 1][0];
}

export function intBetween(min: number, max: number): number {
  return Math.floor(random() * (max - min + 1)) + min;
}

export function floatBetween(min: number, max: number, decimals = 1): number {
  const v = random() * (max - min) + min;
  const f = Math.pow(10, decimals);
  return Math.round(v * f) / f;
}

export function chance(p: number): boolean {
  return random() < p;
}

/** Days ago (or in the future if negative) as an ISO string. */
export function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export function daysAgoDateOnly(days: number): string {
  return daysAgoISO(days).slice(0, 10);
}
