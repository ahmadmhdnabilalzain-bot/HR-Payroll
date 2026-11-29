import type { PayFx } from "./engine";

let pending: Promise<PayFx> | null = null;
let loaded: PayFx | null = null;

/**
 * The engine part of the session pay effects loads as its own chunk
 * (it runs the payroll rules), once; main.tsx preloads it, so a
 * screen reads it with `use(loadPayFx())` and never waits.
 */
export function loadPayFx(): Promise<PayFx> {
  if (pending === null) {
    const p = import("./engine").then((m) => m.buildPayFx());
    void p.then((value) => {
      loaded = value;
      Object.assign(p, { status: "fulfilled", value });
    });
    pending = p;
  }
  return pending;
}

/** The effects engine if loaded, else null. */
export const payfxIfLoaded = (): PayFx | null => loaded;
