import type { ViewProps } from "../kernel/ui";
import { HirePlusGate } from "../hireplus/Gate";
import { Outside } from "../shell/Outside";
import { canSee } from "./access";
import { OrderPage } from "./OrderPage";
import { OrdersList } from "./OrdersList";
import { useOrders } from "./view";

function Body({ rest }: { rest: string[] }) {
  const v = useOrders();
  if (!canSee(v.role)) return <Outside />;
  const [id] = rest;
  return id === undefined || id === "" ? <OrdersList v={v} />
    : <OrderPage v={v} id={id} />;
}

/** `#/verify-orders` (the list) and `#/verify-orders/<id>` (one order).
 * The gate shows the standard page while the switch is off. */
export function VerifyOrdersView(p: ViewProps) {
  return (
    <HirePlusGate id="verifylink">
      <Body rest={p.rest} />
    </HirePlusGate>
  );
}
