import { createElement, use, type ComponentType } from "react";
import type { ViewProps } from "./ui";

/**
 * A value built on first use. The registry reads every `module.ts`, and
 * a module file imports files that import the lists below, so a list
 * built when its own file loads could run while a module is still half
 * loaded. These wrappers read the registry at the first read instead:
 * an array or a record that behaves like the real one.
 */
function trapsOf<T extends object>(get: () => T): ProxyHandler<T> {
  return {
    get: (_t, k) => Reflect.get(get(), k),
    has: (_t, k) => Reflect.has(get(), k),
    ownKeys: () => Reflect.ownKeys(get()),
    getOwnPropertyDescriptor: (_t, k) =>
      Reflect.getOwnPropertyDescriptor(get(), k),
    getPrototypeOf: () => Reflect.getPrototypeOf(get()),
    set: () => { throw new Error("this list is read only"); },
    deleteProperty: () => { throw new Error("this list is read only"); },
  };
}

function memo<T>(f: () => T): () => T {
  let v: { v: T } | null = null;
  return () => (v ??= { v: f() }).v;
}

/** A read-only array, built from `f` on first use. */
export function lazyArray<T>(f: () => readonly T[]): readonly T[] {
  return new Proxy([] as T[], trapsOf<T[]>(memo(() => [...f()])));
}

/** A read-only record, built from `f` on first use. */
export function lazyRecord<T extends object>(f: () => T): Readonly<T> {
  return new Proxy({} as T, trapsOf<T>(memo(f)));
}

/** A lazy view: a component that can be loaded ahead of its first use. */
export type Preloadable = ComponentType<ViewProps> & {
  preload(): Promise<void>;
};

/**
 * A component loaded on first use, from a named export. A view file
 * registers its page this way so the page's code (and what only it
 * imports) stays out of the first load. The shell draws it inside a
 * Suspense boundary, so the route waits for its code and shows the
 * layout skeleton meanwhile. `preload` starts the load ahead of a
 * click (idle time, or a pointer or focus on its link); once the code
 * has arrived the promise is marked fulfilled, as React's `use` reads
 * it, so the page draws in the same frame.
 */
export function lazyNamed<K extends string>(
  load: () => Promise<Record<K, ComponentType<never>>>, name: K,
): Preloadable {
  // The memo lives in this call, not at module level.
  const memo: { view: Promise<ComponentType<ViewProps>> | null } =
    { view: null };
  const view = (): Promise<ComponentType<ViewProps>> => {
    if (memo.view === null) {
      const p = load().then((m) =>
        m[name] as ComponentType<ViewProps>);
      void p.then((value) => {
        Object.assign(p, { status: "fulfilled", value });
      }, () => undefined);
      memo.view = p;
    }
    return memo.view;
  };
  const Named = (props: ViewProps) =>
    createElement(use(view()), props);
  return Object.assign(Named, {
    preload: async (): Promise<void> => {
      await view();
    },
  });
}
