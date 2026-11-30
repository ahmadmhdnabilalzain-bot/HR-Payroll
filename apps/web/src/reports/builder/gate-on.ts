import { AREAS } from "./areas";
import type { BuilderSlice } from "./types";

/** ON by default (24dm); a seat may switch it off, HR or GM back on. */
export const builderOn = (s: { rbuilder?: BuilderSlice["rbuilder"] })
  : boolean => s.rbuilder?.on === true;

/** The three area ids, while the setting is OFF (else none). The seat
 * lists them as hidden; the routes stay reachable. */
export const builderHiddenIds = (s: { rbuilder?: BuilderSlice["rbuilder"] })
  : string[] => builderOn(s) ? [] : AREAS.map((a) => a.id);
