import type { Connector } from "./connector";
import { SALES } from "./sales";
import { TRACKER } from "./tracker";

/** The connectors, in showing order. A real one is added here. */
export const CONNECTORS: readonly Connector[] = [SALES, TRACKER];

export const connectorOf = (id: string): Connector | undefined =>
  CONNECTORS.find((c) => c.id === id);
