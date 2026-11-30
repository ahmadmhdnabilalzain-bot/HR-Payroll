import { useEffect, useRef, type CSSProperties, type RefObject }
  from "react";

/**
 * The mask-width rule (concept D): while amounts are hidden, a figure
 * keeps the width it had when it was last shown, so hiding, showing or
 * a change behind the mask never moves the line it sits on, and the
 * mask says nothing about how many digits are behind it.
 *
 * Widths come from one shared ResizeObserver (no layout read on
 * render); without ResizeObserver the mask simply takes its own width.
 */
const widths = new WeakMap<Element, number>();
let watcher: ResizeObserver | null = null;

function watch(el: Element): () => void {
  if (typeof ResizeObserver === "undefined") return () => undefined;
  watcher ??= new ResizeObserver((entries) => {
    for (const e of entries) {
      const box = e.borderBoxSize?.[0];
      const w = box !== undefined ? box.inlineSize
        : e.target.getBoundingClientRect().width;
      // A figure shown with no box (a closed details) keeps its last.
      if (w > 0) widths.set(e.target, w);
    }
  });
  watcher.observe(el);
  return () => watcher?.unobserve(el);
}

/**
 * Pass the figure's box and whether it is masked; spread the returned
 * style on the masked face. Use the same ref on both faces: they may
 * be different nodes, as the width is read before the ref moves.
 */
export function useMaskWidth(box: RefObject<HTMLElement | null>,
  masked: boolean): CSSProperties | undefined {
  const last = useRef<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (el === null || masked) return undefined;
    return watch(el);
  }, [box, masked]);
  if (!masked) return undefined;
  // The first masked render runs while the ref still holds the shown
  // face (it moves at commit): take its width now, keep it after.
  const shown = box.current === null ? undefined : widths.get(box.current);
  if (shown !== undefined) last.current = shown;
  return last.current === null ? undefined
    : { minInlineSize: `${last.current}px` };
}
