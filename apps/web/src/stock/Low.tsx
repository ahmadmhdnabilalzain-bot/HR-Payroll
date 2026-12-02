import { hrefOf } from "../demo/route";
import type { Action } from "../demo/state";
import type { Explanation } from "../components/explain";
import { Explainable } from "../components/explain/Explain";
import { DownloadPdf, reportPdf } from "../pdf";
import b from "../ui/button.module.css";
import { LinkItem } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Method, Page, Tabs } from "./Bits";
import { purchasePort } from "./ports";
import { lowList, raiseOk, type LowRow } from "./reorder";
import type { StockAction } from "./state";
import type { Stock } from "./useStock";
import type { Say } from "./words";
import { Empty } from "../ui/templates";
import { Card, SectionHeader, StatTile, StatusChip } from "../ui/kit";
import s from "./stock.module.css";

const count = (n: number, say: Say) => ({ kind: "count" as const, n,
  text: say("reo.x.units", { n }) });

/** The working behind a suggested order: the target, less what is free
 * and what is already coming. The sum check holds it (a low row has
 * free plus incoming below the level, so the result is at least 1). */
function suggestExplain(say: Say, r: LowRow, name: string): Explanation {
  const { item } = r.row;
  const target = item.max > 0 ? item.max : 2 * item.reorder;
  return { id: `stock-reorder:${item.id}`, title: say("reo.x.title"),
    subject: `${item.code} ${name}`, summary: say("reo.x.summary"),
    result: { label: say("reo.x.total"), value: count(r.suggest, say) },
    inputs: [{ label: say("reo.free"), value: count(r.free, say),
      from: say("reo.x.from") },
    { label: say("reo.incoming"), value: count(r.incoming, say),
      from: say("reo.x.from") }],
    rules: [{ text: say("reo.x.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [{ text: say(item.max > 0 ? "reo.x.target"
      : "reo.x.targetTwice"), op: "add", value: count(target, say) },
    { text: say("reo.x.free"), op: "less", value: count(r.free, say) },
    { text: say("reo.x.incoming"), op: "less",
      value: count(r.incoming, say) },
    { text: say("reo.x.total"), op: "total",
      value: count(r.suggest, say) }],
    notComputed: [say("reo.x.not")], scope: say("reo.x.scope") };
}

/** `#/stock/low`: items whose free stock plus incoming is at or below
 * their level, the order suggested, and the reorder requests. */
export function LowPage(p: { st: Stock }) {
  const { st } = p;
  const { say, w } = st;
  const toast = useToast();
  const port = purchasePort();
  const rows = lowList(st.state, w, st.today);
  const draft = (r: LowRow): Extract<StockAction,
    { type: "stk-req-raise" }> => ({ type: "stk-req-raise",
    lines: [{ itemId: r.row.item.id, qty: r.suggest }],
    via: "stock", date: st.today, by: st.me, on: st.today });
  const raise = (r: LowRow): void => {
    const a = draft(r);
    if (!raiseOk(st.state.stock, a)) return;
    const asked = port.present ? port.requisition(st.state, [{
      itemId: r.row.item.id, code: r.row.item.code, name: r.row.item.name,
      qty: r.suggest }], st.me, st.today) : null;
    if (port.present && asked === null) {
      toast.show(say("reo.toast.already"));
      return;
    }
    st.act({ ...a, via: asked === null ? "stock" : "purchase" });
    if (asked !== null) st.dispatch(asked as Action);
    toast.show(say(asked === null ? "reo.toast.stock"
      : "reo.toast.purchase"));
  };
  const sep = st.lang === "ar" ? "، " : ", ";
  const unitOf = (id: string): string => {
    const i = w.items.find((x) => x.id === id);
    return i === undefined ? "" : st.unitOf(i.unit);
  };
  const reqs = [...w.reqs].reverse();
  const doc = () => reportPdf({ title: say("reo.pdfTitle"),
    period: say("reo.pdfAsAt", { day: st.day(st.today) }),
    columns: [{ label: say("reo.col.item") },
      { label: say("reo.onHand"), end: true },
      { label: say("reo.held"), end: true },
      { label: say("reo.free"), end: true },
      { label: say("reo.incoming"), end: true },
      { label: say("reo.requested"), end: true },
      { label: say("reo.x.total"), end: true }],
    rows: rows.map((r) => [`${r.row.item.code} ${st.nameOf(r.row.item)}`,
      r.row.qty, r.held, r.free, r.incoming, r.requested, r.suggest]),
    note: say("reo.intro") });
  return (
    <Page title={say("low.title")}>
      <Tabs at="low" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("low.intro")}</p>
      <p className={s.muted}>{say("reo.intro")}</p>
      <Card variant="flat" container>
        <p className={s.methodText}>{say(port.present ? "reo.viaPurchase"
          : "reo.noPurchase")}{port.present && <>{" "}
          <a href="#/purchase/requisitions">{say("reo.purchaseLink")}</a>
        </>}</p>
      </Card>
      {rows.length === 0 && <Empty compact title={say("low.none")} />}
      {rows.length > 0 && <div className={s.actions}>
        <DownloadPdf doc={doc} menu={false} label={say("reo.pdf")}
          filename={`stock-low-${st.today}.pdf`} /></div>}
      <ul className={s.rows}>
        {rows.map((r) => {
          const { item } = r.row;
          const href = hrefOf("stock", "items", item.id);
          const unit = st.unitOf(item.unit);
          const covered = r.requested >= r.suggest;
          const max = item.max > 0 ? st.num(item.max) : say("reo.maxNone");
          const figs: [string, number][] = [[say("reo.onHand"), r.row.qty],
            [say("reo.held"), r.held], [say("reo.free"), r.free],
            [say("reo.incoming"), r.incoming],
            [say("reo.requested"), r.requested]];
          return (
            <LinkItem key={item.id} href={href}>
              <Card container className={s.rowBlock}>
                <div className={s.rowMain}>
                  <a href={href}><strong>{item.code}</strong></a>
                  <span>{st.nameOf(item)}</span>
                  <span className={s.muted}>{say("low.line", {
                    n: st.num(r.row.qty), level: st.num(item.reorder),
                    unit })}</span>
                  <span className={s.muted}>{say("reo.level")}:{" "}
                    {st.num(item.reorder)}, {say("reo.max")}: {max}</span>
                </div>
                <div className={s.rowSide}>
                  <Explainable explanation={suggestExplain(say, r,
                    st.nameOf(item))}>
                    <strong>{say("reo.suggest", { n: st.num(r.suggest),
                      unit })}</strong></Explainable>
                </div>
                <div className={s.figGrid}>
                  {figs.map(([label, n]) => <StatTile key={label} flat
                    label={label} value={st.num(n)} />)}
                </div>
                <p className={s.muted}>{say(item.max > 0 ? "reo.ruleMax"
                  : "reo.ruleTwice", { max: st.num(item.max > 0 ? item.max
                    : 2 * item.reorder) })}</p>
                {st.canWork && <div className={s.rowActions}>
                  {covered ? <StatusChip tone="info">
                    {say("reo.raised")}</StatusChip> : <button type="button"
                    className={`${b.btn} ${b.primary}`}
                    onClick={() => raise(r)}>{say(port.present
                      ? "reo.raise.purchase" : "reo.raise.stock")}</button>}
                  <a className={`${b.btn} ${b.quiet}`} href={hrefOf("stock",
                    "movements", "new", item.id, "in")}>
                    {say("low.stockIn")}</a>
                </div>}
                {r.requested > 0 && <p className={s.muted}>
                  {say("reo.raisedNote", { n: st.num(r.requested), unit })}
                </p>}
              </Card>
            </LinkItem>);
        })}
      </ul>
      <SectionHeader title={say("reo.reqs")} />
      {reqs.length === 0 && <Empty compact title={say("reo.reqNone")} />}
      <ul className={s.rows}>
        {reqs.map((q) => {
          // The request names items that have their own page: its line
          // opens the first one, the way the item rows above do.
          const first = q.lines[0];
          const line = <strong>{say("reo.req.line", { id: q.id,
            day: st.day(q.date), lines: q.lines.map((x) => say(
              "reo.req.item", { code: w.items.find((i) =>
                i.id === x.itemId)?.code ?? "", n: st.num(x.qty),
              unit: unitOf(x.itemId) })).join(sep) })}</strong>;
          return (
            <Card as="li" key={q.id} className={s.reoReq}>
              <div className={s.rowMain}>
                {first === undefined ? line : <a href={hrefOf("stock",
                  "items", first.itemId)}>{line}</a>}
                <span className={s.muted}>
                  {say(`reo.via.${q.via}` as const)}{", "}
                  {say(`reo.status.${q.status}` as const)}</span>
              </div>
              {st.canWork && q.status === "open" && <button type="button"
                className={`${b.btn} ${b.quiet}`} onClick={() => {
                  st.act({ type: "stk-req-close", id: q.id, by: st.me,
                    on: st.today });
                  toast.show(say("reo.closed"));
                }}>{say("reo.close")}</button>}
            </Card>);
        })}
      </ul>
    </Page>
  );
}
