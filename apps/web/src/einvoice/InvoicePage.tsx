import { fils } from "@payroll/engine";
import { Page } from "../ledger/bits";
import { Money } from "../ui/Money";
import { PageFoot, PageHead } from "../ui/templates";
import { hrefOf } from "../demo/route";
import { fmtTrn } from "../payables/util";
import { Pair } from "./Checks";
import { Tabs } from "./Common";
import { fixText } from "./fix";
import type { EinvApi } from "./useEinv";
import type { WordKey } from "./words";
import x from "./einvoice.module.css";
import l from "../ledger/ledger.module.css";

/** `#/einvoice/invoice/<id>`: one invoice and what is wrong with it. */
export function InvoicePage(p: { api: EinvApi; id: string }) {
  const { api, id } = p;
  const { say, checked } = api;
  const d = checked.docs.find((x2) => x2.id === id);
  if (d === undefined) {
    return (
      <Page>
        <PageHead title={say("i.notFound")} />
        <Tabs at="checks" say={say} />
        <a className={x.link} href={hrefOf("einvoice", "checks")}>
          {say("i.back")}</a>
        <PageFoot />
      </Page>);
  }
  const fs = checked.findings.filter((f) => f.docId === d.id);
  const net = d.lines.reduce((a, ln) => a + ln.net, 0);
  const vat = d.lines.reduce((a, ln) => a + (ln.vat ?? 0), 0);
  const trn = (t: string): string => t === "" ? say("i.noValue")
    : fmtTrn(t);
  const number = d.number === "" ? say("i.missing") : d.number;
  return (
    <Page>
      <PageHead title={say("i.title", { number })}
        lede={say(`kind.${d.kind}` as WordKey)}
        back={{ label: say("i.back"), href: hrefOf("einvoice", "checks") }} />
      <Tabs at="checks" say={say} />
      <section className={l.card} aria-label={say("i.findings")}>
        <h2 className={l.h2}>{say("i.findings")}</h2>
        {fs.length === 0 && <p className={l.note}>{say("i.clean")}</p>}
        <ul className={l.stack}>
          {fs.map((f, i) => (
            <li key={`${f.code}-${f.n}-${i}`}>
              <span className={x.chip}>{say(`c.${f.check}` as WordKey)}</span>
              {" "}{fixText(say, f)} <Pair f={f} api={api} /></li>))}
        </ul>
        {d.kind === "supplier" && (
          <a className={x.link} href={d.href}>{say("i.openBill")}</a>)}
      </section>
      <section className={l.card} aria-label={say("i.title", { number })}>
        <dl className={l.sums}>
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
        <h2 className={l.h2}>{say("i.lines")}</h2>
        <div className={x.scroll}>
          <table className={`${l.table} ${x.wide}`}>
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
        <dl className={l.sums}>
          <div><dt>{say("i.total")}</dt><dd>
            <Money value={fils(BigInt(net + vat))} tween={false} /></dd></div>
        </dl>
      </section>
      <PageFoot />
    </Page>
  );
}
