import { useEffect, useSyncExternalStore } from "react";

/**
 * Is there an unsaved form on screen? Two sources: a form that says so
 * (`useDirtyForm(true)`), and a watch on typing in any <form> (a field
 * outside a form, a search field, or one marked `data-no-dirty` is a
 * filter, not an entry). A submit, or leaving the page, clears the
 * watch. The shell asks before it closes or leaves a tab with unsaved
 * entries, and the browser asks before the window closes.
 */
let typed = false;
let declared = 0;
const subs = new Set<() => void>();
const tell = (): void => subs.forEach((f) => f());

const isDirty = (): boolean => typed || declared > 0;

function setTyped(v: boolean): void {
  if (typed === v) return;
  typed = v;
  tell();
}

/** True while the page under the shell has unsaved entries. */
export function useDirty(): boolean {
  return useSyncExternalStore((f) => {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  }, isDirty, () => false);
}

export const pageIsDirty = isDirty;

/** Forgets the watched typing (after a confirmed leave or a route). */
export const clearDirty = (): void => setTyped(false);

/** For a form that knows it holds unsaved changes. */
export function useDirtyForm(dirty: boolean): void {
  useEffect(() => {
    if (!dirty) return undefined;
    declared += 1;
    tell();
    return () => {
      declared -= 1;
      tell();
    };
  }, [dirty]);
}

const SKIP = new Set(["search", "button", "submit", "reset", "hidden"]);

/** Installs the typing watch once; returns its remover. */
export function watchTyping(): () => void {
  const onInput = (e: Event): void => {
    const el = e.target;
    if (!(el instanceof HTMLElement)) return;
    if (el.closest("form") === null || el.closest("[data-no-dirty]") !== null
      || el.closest("[role=search]") !== null) return;
    if (el instanceof HTMLInputElement && SKIP.has(el.type)) return;
    setTyped(true);
  };
  const off = (): void => setTyped(false);
  const leave = (e: BeforeUnloadEvent): void => {
    if (!isDirty()) return;
    e.preventDefault();
    e.returnValue = "";
  };
  addEventListener("input", onInput, true);
  addEventListener("submit", off, true);
  addEventListener("hashchange", off);
  addEventListener("beforeunload", leave);
  return () => {
    removeEventListener("input", onInput, true);
    removeEventListener("submit", off, true);
    removeEventListener("hashchange", off);
    removeEventListener("beforeunload", leave);
  };
}
