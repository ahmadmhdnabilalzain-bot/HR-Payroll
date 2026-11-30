import type { ViewProps } from "../kernel/ui";
import { Page } from "./Bits";
import { Overview } from "./Overview";
import { ProductForm, ProductList } from "./Products";
import { ReturnForm, ReturnList, ReturnPage } from "./Returns";
import { SalePage, SalesList } from "./Sales";
import { SetupPage } from "./Setup";
import { ShiftList, ShiftPage } from "./Shifts";
import { Till, useTillState } from "./Till";
import { usePos } from "./usePos";
import s from "./pos.module.css";

/** `#/pos/...`: the one view of the module; it guards the seat. */
export function PosView(p: ViewProps) {
  const pos = usePos();
  const till = useTillState();
  const [a, b] = p.rest;
  if (!pos.allowed) {
    return <Page title={pos.say("na.title")}>
      <p className={s.muted}>{pos.say("na.body")}</p></Page>;
  }
  if (a === "till") return <Till pos={pos} t={till} />;
  if (a === "sales") {
    return b === undefined ? <SalesList pos={pos} />
      : <SalePage pos={pos} id={b} />;
  }
  if (a === "shifts") {
    return b === undefined ? <ShiftList pos={pos} />
      : <ShiftPage pos={pos} id={b} />;
  }
  if (a === "returns") {
    if (b === undefined) return <ReturnList pos={pos} />;
    return b.startsWith("ret-") ? <ReturnPage pos={pos} id={b} />
      : <ReturnForm pos={pos} id={b} />;
  }
  if (a === "products" || a === "setup") {
    if (!pos.canPrice) {
      return <Page title={pos.say("na.title")}>
        <p className={s.muted}>{pos.say("na.office")}</p></Page>;
    }
    if (a === "setup") return <SetupPage pos={pos} />;
    if (b === undefined) return <ProductList pos={pos} />;
    return <ProductForm pos={pos} id={b === "new" ? "" : b} />;
  }
  return <Overview pos={pos} />;
}
