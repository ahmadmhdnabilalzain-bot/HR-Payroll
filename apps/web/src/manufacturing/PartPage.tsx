import { hrefOf } from "../demo/route";
import { Explainable } from "../components/explain/Explain";
import b from "../ui/button.module.css";
import { LinkItem } from "../ui/RowLink";
import { Amt, crumb, Method, Page, Tabs } from "./Bits";
import { stdExplain } from "./explain-master";
import { whereUsed, type BomDef } from "./math/bom";
import type { Mfg } from "./useMfg";
import { activeBom, freeQty, onHand, partOf, reservedQty, routingFor,
  stdUnit } from "./world";
import s from "./mfg.module.css";

/** `#/mfg/parts/<id>`: details, stock, standard cost, where used. */
export function PartPage(p: { st: Mfg; id: string }) {
  const { st } = p;
  const { say, m } = st;
  const x = partOf(m, p.id);
  if (x === undefined) {
    return <Page title={say("part.title")}><Tabs at="parts" say={say} />
      <p className={s.muted}>{say("part.gone")}</p></Page>;
  }
  const made = x.kind !== "raw";
  const used = whereUsed(m.boms as BomDef[], x.id);
  const rows: [string, string][] = [
    [say("part.kind"), say(`kind.${x.kind}`)],
    [say("part.unit"), st.unitOf(x.unit)],
    [say("part.lead"), st.num(x.leadDays)],
    [say("part.lot"), st.num(x.lotSize)],
    [say("part.safety"), st.num(x.safety)],
    [say("part.supplier"), x.supplier === "" ? "-" : x.supplier],
    [say("part.stockCode"), x.stockCode === "" ? "-" : x.stockCode],
  ];
  const figs: [string, number][] = [
    [say("part.onHand"), onHand(m, x.id)],
    [say("part.reserved"), reservedQty(m, x.id)],
    [say("part.free"), freeQty(m, x.id)]];
  return (
    <Page title={`${x.code} ${st.nameOf(x)}`}>
      <Tabs at="parts" say={say} />
      <Method say={say} />
      {crumb(st, "part.back", ["parts"])}
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("mfg", "parts", x.id, "edit")}>{say("cmn.edit")}</a>
      </div>}
      <dl className={s.reoFigs}>
        {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        {figs.map(([k, n]) => <div key={k}><dt>{k}</dt>
          <dd>{st.num(n)}</dd></div>)}
      </dl>
      <h2 className={s.h2}>{say("part.std")}</h2>
      <p>
        <Explainable explanation={stdExplain(say, m, x, st.nameOf)}>
          <Amt n={stdUnit(m, x.id)} /></Explainable>
      </p>
      <p className={s.muted}>{say(made ? "part.stdMade" : "part.stdBought")}
      </p>
      {made && <ul className={s.rows}>
        <LinkItem href={hrefOf("mfg", "boms", x.id)} className={s.row}>
          <div className={s.rowMain}>
            <a href={hrefOf("mfg", "boms", x.id)}>{say("part.bom")}</a>
            <span className={s.muted}>{activeBom(m, x.id) === null
              ? say("part.noBom") : say("part.bomV", { v:
                activeBom(m, x.id)?.version ?? 0 })}</span></div>
        </LinkItem>
        <LinkItem href={hrefOf("mfg", "routings", x.id)} className={s.row}>
          <div className={s.rowMain}>
            <a href={hrefOf("mfg", "routings", x.id)}>{say("part.routing")}
            </a>
            <span className={s.muted}>{routingFor(m, x.id) === undefined
              ? say("part.noRouting") : say("part.routingN", { n:
                routingFor(m, x.id)?.ops.length ?? 0 })}</span></div>
        </LinkItem>
      </ul>}
      <h2 className={s.h2}>{say("part.used")}</h2>
      {used.length === 0 && <p className={s.muted}>{say("part.usedNone")}
      </p>}
      <ul className={s.rows}>
        {used.map((u) => {
          const par = partOf(m, u.parentId);
          const href = hrefOf("mfg", "boms", u.parentId);
          return (
            <LinkItem key={u.bomId} href={href} className={s.row}>
              <div className={s.rowMain}>
                <a href={href}>{par?.code ?? u.parentId}</a>
                <span>{par === undefined ? "" : st.nameOf(par)}</span>
              </div>
            </LinkItem>);
        })}
      </ul>
    </Page>
  );
}
