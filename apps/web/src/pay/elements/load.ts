import { use } from "react";
import type { ElPeople } from "./people";

let pending: Promise<ElPeople> | null = null;

/**
 * The people chunk loads once (it builds the demo company and runs the
 * payroll engine), marked fulfilled the way React's `use` reads it, so
 * later renders never suspend.
 */
export function loadElPeople(): Promise<ElPeople> {
  if (pending === null) {
    const p = import("./people").then((m) => m.buildElPeople());
    void p.then((value) => {
      Object.assign(p, { status: "fulfilled", value });
    });
    pending = p;
  }
  return pending;
}

/** The people; suspends on first use while the chunk loads. */
export function useElPeople(): ElPeople {
  return use(loadElPeople());
}
