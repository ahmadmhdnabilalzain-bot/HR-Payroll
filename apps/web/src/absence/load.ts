import type { AbsenceFx } from "./engine";

let pending: Promise<AbsenceFx> | null = null;
let loaded: AbsenceFx | null = null;

/**
 * The engine part of the pay impact notice loads as its own chunk (it
 * runs the payroll rules), once. A screen reads it with
 * `use(loadAbsenceFx())`; once loaded the promise is marked fulfilled
 * the way React's `use` reads it, so later renders never suspend.
 */
export function loadAbsenceFx(): Promise<AbsenceFx> {
  if (pending === null) {
    const p = import("./engine").then((m) => m.buildAbsenceFx());
    void p.then((value) => {
      loaded = value;
      Object.assign(p, { status: "fulfilled", value });
    });
    pending = p;
  }
  return pending;
}

/** The engine part if loaded, else null. */
export const absenceFxIfLoaded = (): AbsenceFx | null => loaded;
