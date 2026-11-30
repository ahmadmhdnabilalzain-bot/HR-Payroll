import { OrderDetail } from "./OrderDetail";
import { OrderForm } from "./OrderForm";
import { OrderList } from "./OrderList";
import type { Mfg } from "./useMfg";

/** `#/mfg/orders[/new | /<id>[/edit]]`. */
export function OrdersPage(p: { st: Mfg; rest: string[] }) {
  const [a, b] = p.rest;
  if (a === undefined) return <OrderList st={p.st} />;
  if (a === "new") return <OrderForm st={p.st} id="" />;
  if (b === "edit") return <OrderForm st={p.st} id={a} />;
  return <OrderDetail st={p.st} id={a} />;
}
