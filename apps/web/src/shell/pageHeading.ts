import { pageLabel } from "../nav/IndexSheet";

/** When to look for the heading: the first look, the gap between looks,
 * and how many looks to make before giving up. */
export interface HeadingWait {
  first: number;
  every: number;
  tries: number;
}

/**
 * Calls `use` with the heading of the page on screen, once it has one.
 * A route whose screen is still loading (a lazy chunk behind a skeleton)
 * has no heading yet, so the look is retried rather than read as the
 * route key. If no heading comes within the tries, `use` is not called
 * and the caller keeps the wording it already shows. Returns a cancel.
 */
export function onPageHeading(use: (label: string) => void,
  wait: HeadingWait): () => void {
  let id: ReturnType<typeof setTimeout> | undefined;
  let left = wait.tries;
  const look = (): void => {
    const label = pageLabel();
    if (label !== "") {
      use(label);
      return;
    }
    if (left > 0) {
      left -= 1;
      id = setTimeout(look, wait.every);
    }
  };
  id = setTimeout(look, wait.first);
  return () => clearTimeout(id);
}
