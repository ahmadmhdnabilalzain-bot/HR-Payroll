import { fils } from "@payroll/engine";
import { hrefOf } from "../../demo/route";
import { Card, SectionHeader } from "../../ui/kit";
import { Money } from "../../ui/Money";
import { Empty, PageHead } from "../../ui/templates";
import b from "../../ui/button.module.css";
import f from "../flow/flow.module.css";
import { Account } from "./Account";
import { NoRecall } from "./NoRecall";
import { totalsOf } from "./model";
import { useCorr } from "./useCorr";
import s from "../PayRun.module.css";

/** `#/pay-run/run-corrections`: the corrections to this run. */
export function CorrList() {
  const { say, items, signedOff, v, day } = useCorr();
  const why = v.seat !== "hr" ? say("wait.seat")
    : !signedOff ? say("wait.run") : null;
  return (
    <section aria-labelledby="corr-title" className={s.step}>
      <PageHead id="corr-title" title={say("title")} lede={say("lede")}
        actions={why === null ? (
          <a className={`${b.btn} ${b.primary} ${b.large}`}
            href={hrefOf("pay-run", "run-corrections", "new")}>
            {say("new")}</a>
        ) : undefined} />
      <NoRecall />
      {why !== null && (
        <p className={s.why} role="status" data-testid="corr-why">
          {why}</p>)}
      <Card variant="flat" as="section" labelledBy="corr-list-title"
        className={f.card}>
      <SectionHeader id="corr-list-title" title={say("list.heading")} />
      {items.length === 0 ? <Empty compact title={say("list.empty")} />
        : (
          <div className={f.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">{say("col.prepared")}</th>
                <th scope="col">{say("col.reason")}</th>
                <th scope="col" className={s.numCol}>{say("col.people")}</th>
                <th scope="col" className={s.numCol}>{say("col.to")}</th>
                <th scope="col" className={s.numCol}>{say("col.back")}</th>
                <th scope="col">{say("col.status")}</th>
                <th scope="col"><span className="visually-hidden">
                  {say("col.open")}</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((c) => {
                const t = totalsOf(c.lines);
                return (
                  <tr key={c.id}>
                    <td>{day(c.signs[0]?.on ?? "")}</td>
                    <td>{c.reason}</td>
                    <td className={s.numCol}>
                      {new Set(c.lines.map((l) => l.employee)).size}</td>
                    <td className={s.numCol}>
                      <Money value={fils(BigInt(t.toPeople))} size="sm" />
                    </td>
                    <td className={s.numCol}>
                      <Money value={fils(BigInt(t.back))} size="sm" /></td>
                    <td>{say(`st.${c.status}`)}</td>
                    <td>
                      <a className={s.inlineLink} aria-label={`${say("open")}`
                        + `: ${c.reason}`}
                      href={hrefOf("pay-run", "run-corrections", c.id)}>
                        {say("open")}</a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </Card>
      <Account />
    </section>
  );
}
