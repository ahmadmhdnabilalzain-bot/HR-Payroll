/**
 * Resolves with `fallback` if `work` takes longer than `ms` (real
 * time; a timer, not the injected clock). For lookups that must never
 * hold a request open (re-review R8; the HTTP client has its own
 * timer that also destroys the socket).
 */
export function withDeadline<T>(work: Promise<T>, ms: number, fallback: T)
  : Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    work.then((v) => {
      clearTimeout(timer);
      resolve(v);
    }, () => {
      clearTimeout(timer);
      resolve(fallback);
    });
  });
}
