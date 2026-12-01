import { useEffect } from "react";
import { navigate } from "../demo/route";
import { useDemo, type Role } from "../demo/state";
import { FinGate } from "../finswitch/Gate";
import type { ViewProps } from "../kernel/ui";
import { mayOpen } from "../nav/registry";
import { Outside } from "../shell/Outside";
import { DeliveryLog } from "./DeliveryLog";
import { Destinations } from "./Destinations";
import { Schedules } from "./Schedules";
import { MAY_EDIT } from "./state";

/**
 * `#/filedrop/<page>`: destinations, schedules and the delivery log.
 * Behind the Finance features switch, and for HR and the General manager
 * only: the route is refused by URL for any other seat, with the shell's
 * own "outside" page, as the Labour pages do.
 */
export function FileDropView(p: ViewProps) {
  return (
    <FinGate feature="filedrop">
      <Pages rest={p.rest} />
    </FinGate>
  );
}

function Pages(p: ViewProps) {
  const { state } = useDemo();
  const role: Role = state.role;
  const page = p.rest[0];
  useEffect(() => {
    if (page === undefined && MAY_EDIT(role)) {
      navigate("filedrop", "destinations");
    }
  }, [page, role]);
  if (page === undefined) return null;
  const open = MAY_EDIT(role) &&
    mayOpen(role, { section: "filedrop", rest: [page] });
  if (!open) return <Outside />;
  switch (page) {
    case "destinations": return <Destinations />;
    case "schedules": return <Schedules />;
    case "log": return <DeliveryLog />;
    default: return <Outside />;
  }
}
