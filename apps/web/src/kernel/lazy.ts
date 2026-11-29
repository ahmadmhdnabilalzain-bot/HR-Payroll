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
