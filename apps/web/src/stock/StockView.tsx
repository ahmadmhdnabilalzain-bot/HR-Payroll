import { Suspense, type ReactNode } from "react";
import { hrefOf } from "../demo/route";
import type { ViewProps } from "../kernel/ui";
import { Loading } from "../ui/templates";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { Amt, Method, Page, Tabs } from "./Bits";
import { ByPlacePage } from "./ByPlace";
import { CountsPage } from "./Counts";
import { ItemForm, ItemList } from "./Items";
import { LocationsPage } from "./Locations";
import { ReceiptsPage } from "./Receipts";
import { ReservationsPage } from "./Reservations";
import { TransfersPage } from "./Transfers";
import { VariancesPage } from "./Variances";
import { ItemPage } from "./ItemPage";
import { LowPage } from "./Low";
import { MoveForm } from "./MoveForm";
import { MovementsPage } from "./Movements";
import { useStock, type Stock } from "./useStock";
import { ValuationPage } from "./Valuation";
import { inTransit, isLive, lowRows, totalValue, transitValue, valuation }
  from "./world";
import s from "./stock.module.css";

function Overview(p: { st: Stock }) {
  const { st } = p;
  const { say, w } = st;
  const rows = valuation(w, st.today);
  const total = totalValue(rows);
  const tiles: [string, ReactNode, string[], string][] = [
    [say("ov.items"), st.num(w.items.length), ["items"],
      say("ov.itemsNote")],
    [say("ov.low"), st.num(lowRows(w, st.today).length), ["low"],
      say("ov.lowNote")],
    [say("ov.moves"), st.num(w.moves.length), ["movements"],
      say("ov.movesNote")],
    [say("ov.value"), <Amt n={total + transitValue(w)} />, ["valuation"],
      say("ov.valueNote")],
    [say("ov.places"), st.num(w.places.length), ["locations"],
      say("ov.placesNote")],
    [say("ov.transit"), <>{say("ov.transitUnits", { n: st.num(
      inTransit(w).reduce((n, x) => n + x.qty, 0)) })}
      {" "}<Amt n={transitValue(w)} /></>, ["transfers"],
      say("ov.transitNote")],
    [say("ov.held"), st.num(w.res.filter((r) => isLive(r, st.today))
      .reduce((n, r) => n + r.qty, 0)), ["reservations"],
      say("ov.heldNote")],
    [say("ov.counts"), st.num(w.counts.filter((c) => c.status === "open")
      .length), ["counts"], say("ov.countsNote")],
  ];
  return (
    <Page title={say("ov.title")}>
      <Tabs at="" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("ov.intro")}</p>
      <ul className={s.statGrid}>
        {tiles.map(([label, n, rest, note]) => (
          <li key={label}>
            <StatTile label={label} value={n} sub={note}
              href={hrefOf("stock", ...rest)} />
          </li>))}
      </ul>
      <Card as="section" labelledBy="stock-ov-setting">
        <SectionHeader id="stock-ov-setting" title={say("ov.setting")} />
        <p className={s.blockText}>{say("ov.settingBody", { rounding:
          say("method.rounding") })}</p>
        <p className={s.muted}>{say("ov.settingNote")}</p>
      </Card>
      <Card as="section" labelledBy="stock-ov-steps">
        <SectionHeader id="stock-ov-steps" title={say("ov.steps")} />
        <ol className={s.checks}>
          {(["ov.s1", "ov.s2", "ov.s3", "ov.s4", "ov.s5"] as const)
            .map((k) => <li key={k}>{say(k)}</li>)}
        </ol>
      </Card>
      <Card variant="flat" informational>
        <p className={s.methodText}>{say("ov.honest")}</p>
      </Card>
    </Page>
  );
}

function Routed(p: { st: Stock; rest: string[] }) {
  const { st } = p;
  const [a, b, c, d, e] = p.rest;
  if (a === "items") {
    if (b === "new") return <ItemForm st={st} id="" />;
    if (b === undefined) return <ItemList st={st} />;
    return c === "edit" ? <ItemForm st={st} id={b} />
      : <ItemPage st={st} id={b} />;
  }
  if (a === "movements") {
    if (b === "new") return <MoveForm st={st}
      {...(c === undefined ? {} : { itemId: c })}
      {...(d === undefined ? {} : { kind: d })}
      {...(e === undefined ? {} : { resId: e })} />;
    return <MovementsPage st={st} />;
  }
  if (a === "locations") return <LocationsPage st={st}
    rest={p.rest.slice(1)} />;
  if (a === "transfers") return <TransfersPage st={st}
    rest={p.rest.slice(1)} />;
  if (a === "reservations") return <ReservationsPage st={st}
    rest={p.rest.slice(1)} />;
  if (a === "counts") return <CountsPage st={st} rest={p.rest.slice(1)} />;
  if (a === "receipts") return <ReceiptsPage st={st}
    rest={p.rest.slice(1)} />;
  if (a === "by-place") return <ByPlacePage st={st} rest={[]} />;
  if (a === "variances") return <VariancesPage st={st} rest={[]} />;
  if (a === "low") return <LowPage st={st} />;
  if (a === "valuation") return <ValuationPage st={st} />;
  return <Overview st={st} />;
}

/** `#/stock/...`: the one view of the module; it guards the seat. */
export function StockView(p: ViewProps) {
  const st = useStock();
  if (!st.allowed) {
    return <Page title={st.say("na.title")}>
      <p className={s.muted}>{st.say("na.body")}</p></Page>;
  }
  return (
    <Suspense fallback={<Loading label={st.say("loading")} page />}>
      <Routed st={st} rest={p.rest} />
    </Suspense>
  );
}
