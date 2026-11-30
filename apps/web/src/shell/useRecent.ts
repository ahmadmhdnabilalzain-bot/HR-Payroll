import { useEffect, useRef } from "react";
import type { Route } from "../demo/route";
import { pageLabel, stamp } from "../nav/IndexSheet";
import { useNavPrefs } from "../nav/navPrefs";

/**
 * Remembers the pages a person opens (per person, newest first) for the
 * index sheet's Recent list. Waits a moment after a route change so the
 * page's heading is on screen to name it; Home itself is not recorded.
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
    const id = setTimeout(() => {
      const label = pageLabel();
      if (label !== "") {
        remember.current({ href: location.hash, label, at: stamp() });
      }
    }, 800);
    return () => clearTimeout(id);
  }, [key, on, route.section, route.rest]);
}
