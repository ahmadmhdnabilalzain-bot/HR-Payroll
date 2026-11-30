/**
 * Work in progress, told to the page by two window events so the
 * thin progress line (ProgressLine.tsx) can show it. No module state:
 * the line keeps the count. Nothing here waits for anything: it only
 * says that work began and that it ended.
 */
export const WORK_START = "mf:work-start";
export const WORK_END = "mf:work-end";

function say(name: string): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(name));
}

/** Work began. Returns the call that says it ended (safe to repeat). */
export function beginWork(): () => void {
  say(WORK_START);
  let open = true;
  return () => {
    if (!open) return;
    open = false;
    say(WORK_END);
  };
}

/** Show the line while `p` runs; hands `p` back unchanged. */
export function trackWork<T>(p: Promise<T>): Promise<T> {
  const end = beginWork();
  void p.then(end, end);
  return p;
}
