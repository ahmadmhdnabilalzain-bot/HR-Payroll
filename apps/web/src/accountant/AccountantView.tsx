import { Suspense } from "react";
import { useDemo } from "../demo/state";
import { Outside } from "../shell/Outside";
import { Loading } from "../ui/templates";
import type { ViewProps } from "../kernel/ui";
import { Finance } from "./Finance";
import { FinanceItem } from "./FinanceItem";
import { Room } from "./Room";
import { maySee, useWork } from "./useWork";

function Routed(p: { rest: string[] }) {
  const [page, id] = p.rest;
  if (page === "room") return <Room />;
  if (page === "item" && id !== undefined) return <FinanceItem id={id} />;
  return <Finance />;
}

/**
 * `#/accountant`: the accountant workspace.
 *
 *   #/accountant             the finance officer's page: status, time
 *                            box, shared items, view log
 *   #/accountant/item/<id>   one shared item with its comments
 *   #/accountant/room        the accountant's own view (a preview)
 *
 * The page shows pay, so the IT manager and anyone without the seat
 * are outside it (the route guard says so first).
 */
export function AccountantView(p: ViewProps) {
  const { state } = useDemo();
  const w = useWork();
  if (!maySee(state)) return <Outside />;
  return (
    <Suspense fallback={<Loading label={w.say("loading")} page />}>
      <Routed rest={p.rest} />
    </Suspense>
  );
}
