import { fils } from "@payroll/engine";
import { useId } from "react";
import { hrefOf } from "../demo/route";
import { fmtTrn } from "../payables/util";
import { buttonClass } from "../ui/Button";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { PageFoot, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { Pair } from "./Checks";
import { Tabs } from "./Common";
import { fixText } from "./fix";
import type { EinvApi } from "./useEinv";
import type { WordKey } from "./words";
import x from "./einvoice.module.css";

/** `#/einvoice/invoice/<id>`: one invoice and what is wrong with it. */
export function InvoicePage(p: { api: EinvApi; id: string }) {
  const { api, id } = p;
  const { say, checked } = api;
  const findingsId = useId();
  const linesId = useId();
  const d = checked.docs.find((x2) => x2.id === id);
  if (d === undefined) {
    return (
      <div className={t.page}>
        <PageHead title={say("i.notFound")} />
        <Tabs at="checks" say={say} />
        <a className={buttonClass("quiet")}
          href={hrefOf("einvoice", "checks")}>{say("i.back")}</a>
        <PageFoot />
      </div>);
  }
  const fs = checked.findings.filter((f) => f.docId === d.id);
  const net = d.lines.reduce((a, ln) => a + ln.net, 0);
  const vat = d.lines.reduce((a, ln) => a + (ln.vat ?? 0), 0);
  const trn = (t2: string): string => t2 === "" ? say("i.noValue")
    : fmtTrn(t2);
  const number = d.number === "" ? say("i.missing") : d.number;
  return (
    <div className={t.page}>
      <PageHead title={say("i.title", { number })}
        lede={say(`kind.${d.kind}` as WordKey)}
        back={{ label: say("i.back"), href: hrefOf("einvoice", "checks") }} />
      <Tabs at="checks" say={say} />
      <Card as="section" labelledBy={findingsId} pad="md">
        <div className={x.stack}>
          <SectionHeader level={2} id={findingsId}
            title={say("i.findings")} />
          {fs.length === 0 && <p className={x.note}>{say("i.clean")}</p>}
          <ul className={x.stack}>
            {fs.map((f, i) => (
              <li key={`${f.code}-${f.n}-${i}`}>
                <StatusChip tone="attention">
                  {say(`c.${f.check}` as WordKey)}</StatusChip>
                {" "}{fixText(say, f)} <Pair f={f} api={api} /></li>))}
          </ul>
          {d.kind === "supplier" && (
            <div className={x.actions}>
              <a className={buttonClass("quiet")} href={d.href}>
                {say("i.openBill")}</a>
            </div>)}
        </div>
      </Card>
      <Card as="section" ariaLabel={say("i.title", { number })} pad="md">
        <div className={x.stack}>
          <dl className={x.sums}>
            <div><dt>{say("i.seller")}</dt><dd>{d.seller.name}</dd>
              <dd className={x.hash}>{say("i.trn")}: {trn(d.seller.trn)}</dd>
            </div>
            <div><dt>{say("i.buyer")}</dt><dd>{d.buyer.name}</dd>
              <dd className={x.hash}>{say("i.trn")}: {trn(d.buyer.trn)}</dd>
            </div>
            <div><dt>{say("i.issue")}</dt>
              <dd>{d.issueDate === "" ? say("i.noValue") : api.day(d.issueDate)}
              </dd></div>
            <div><dt>{say("i.due")}</dt>
              <dd>{d.dueDate === "" ? say("i.noValue") : api.day(d.dueDate)}
              </dd></div>
          </dl>
          <SectionHeader level={2} id={linesId} title={say("i.lines")} />
          <div className={x.scroll} role="region" tabIndex={0}
            aria-labelledby={linesId}>
            <table className={x.table}>
              <thead><tr>
                <th scope="col">{say("i.col.line")}</th>
                <th scope="col">{say("i.col.desc")}</th>
                <th scope="col">{say("i.col.code")}</th>
                <th scope="col">{say("i.col.net")}</th>
                <th scope="col">{say("i.col.vat")}</th>
              </tr></thead>
              <tbody>
                {d.lines.map((ln, i) => (
                  <tr key={`${i}-${ln.description}`}>
                    <td>{i + 1}</td><td>{ln.description}</td>
                    <td>{ln.taxCode}</td>
                    <td><Money value={fils(BigInt(ln.net))} size="sm"
                      tween={false} /></td>
                    <td>{ln.vat === null ? say("i.noValue")
                      : <Money value={fils(BigInt(ln.vat))} size="sm"
                        tween={false} />}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          <dl className={x.sums}>
            <div><dt>{say("i.total")}</dt><dd>
              <Money value={fils(BigInt(net + vat))} tween={false} /></dd></div>
          </dl>
        </div>
      </Card>
      <PageFoot />
    </div>
  );
}
