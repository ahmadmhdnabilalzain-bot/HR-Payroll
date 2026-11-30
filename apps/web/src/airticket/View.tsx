import type { ViewProps } from "../views";
import { Mine } from "./Mine";
import { Queue } from "./Queue";
import { Register } from "./Register";
import { Setup } from "./Setup";

/** `#/airticket/<page>`: my, person/<id>, register, claims, setup. */
export function AirticketView(p: ViewProps) {
  switch (p.rest[0]) {
    case "setup": return <Setup />;
    case "register": return <Register />;
    case "claims": return <Queue />;
    case "person": return <Mine personId={p.rest[1] ?? null} />;
    default: return <Mine personId={null} />;
  }
}
