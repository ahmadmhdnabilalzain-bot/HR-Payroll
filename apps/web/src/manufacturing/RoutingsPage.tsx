import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { LinkItem } from "../ui/RowLink";
import { Amt, Method, Page, Tabs } from "./Bits";
import { CentreForm } from "./CentreForm";
import { RoutingEditor } from "./RoutingEditor";
import type { Mfg } from "./useMfg";
import { routingFor } from "./world";
import s from "./mfg.module.css";

/** `#/mfg/routings`, `/<partId>`, `/wc/new`, `/wc/<id>`. */
export function RoutingsPage(p: { st: Mfg; rest: string[] }) {
  const [a, c] = p.rest;
  if (a === "wc") return <CentreForm st={p.st} id={c === "new" ? ""
    : c ?? ""} />;
  if (a !== undefined) return <RoutingEditor st={p.st} partId={a} />;
  return <RoutingList st={p.st} />;
}

function RoutingList(p: { st: Mfg }) {
  const { st } = p;
  const { say, m } = st;
  const made = m.parts.filter((x) => x.kind !== "raw");
  return (
    <Page title={say("rt.title")}>
      <Tabs at="routings" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("rt.intro")}</p>
      <ul className={s.rows}>
        {made.map((x) => {
          const href = hrefOf("mfg", "routings", x.id);
          const r = routingFor(m, x.id);
          return (
            <LinkItem key={x.id} href={href} className={s.row}>
              <div className={s.rowMain}>
                <a href={href}><strong>{x.code}</strong></a>
                <span>{st.nameOf(x)}</span>
                <span className={s.muted}>{r === undefined
                  ? say("rt.none") : say("rt.steps", { n: r.ops.length,
                    sub: r.ops.filter((o) => o.supplier !== "").length })}
                </span>
              </div>
            </LinkItem>);
        })}
      </ul>
      <h2 className={s.h2}>{say("wc.title")}</h2>
      <p className={s.muted}>{say("wc.intro")}</p>
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("mfg", "routings", "wc", "new")}>{say("wc.add")}</a>
      </div>}
      <ul className={s.rows}>
        {m.centres.map((c) => {
          const href = hrefOf("mfg", "routings", "wc", c.id);
          return (
            <LinkItem key={c.id} href={href} className={s.row}>
              <div className={s.rowMain}>
                <a href={href}><strong>{c.code}</strong></a>
                <span>{st.lang === "ar" && c.nameAr !== "" ? c.nameAr
                  : c.name}</span>
                <span className={s.muted}>{say("wc.minutes",
                  { n: st.num(c.minutesPerDay) })}</span></div>
              <div className={s.rowSide}>
                <Amt n={c.labourPerHour + c.overheadPerHour} />
                <span className={s.muted}>{say("wc.perHour")}</span></div>
            </LinkItem>);
        })}
      </ul>
    </Page>
  );
}
