import { useEffect, useRef } from "react";
import type { Route } from "../demo/route";
import { stamp } from "../nav/IndexSheet";
import { useNavPrefs } from "../nav/navPrefs";
import { onPageHeading } from "./pageHeading";

/**
 * Remembers the pages a person opens (per person, newest first) for the
 * index sheet's Recent list. Waits a moment after a route change so the
 * page's heading is on screen to name it (a page still loading is not
 * recorded under its route key); Home itself is not recorded.
 */
export function useRecent(route: Route, on: boolean): void {
  const nav = useNavPrefs();
  const remember = useRef(nav.remember);
  remember.current = nav.remember;
  const key = `${route.section}/${route.rest.join("/")}`;
  useEffect(() => {
    if (!on || route.section === "home" && route.rest.length === 0) {
      return undefined;
    }
    return onPageHeading((label) => {
      remember.current({ href: location.hash, label, at: stamp() });
    }, { first: 800, every: 100, tries: 50 });
  }, [key, on, route.section, route.rest]);
}
