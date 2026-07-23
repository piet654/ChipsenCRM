// Deterministic, human-scannable ids for demo fixtures — namespaced so a
// stray real-mode id can never collide with one of these.
export function demoId(namespace: string, n: number): string {
  return `demo-${namespace}-${String(n).padStart(3, "0")}`;
}
