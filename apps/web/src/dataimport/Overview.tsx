import { useMemo } from "react";
import { ExplainLink } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { CircleDashed, ListChecks, Users, Wallet } from "../ui/kit/icons";
import { Money } from "../ui/Money";
import { RowLink } from "../ui/RowLink";
import { Guide, PageFoot, PageHead } from "../ui/templates";
import { daysPlain, keyOf, maskIban, toFils } from "./norm";
import { balancesHeld, overlayPeople } from "./overlay";
import { batchExplain, heldExplain } from "./explain";
import { useDemoPeople, useSay } from "./shared";
import { say as sayIn } from "./strings";
import s from "./dataimport.module.css";

/** `#/dimport`: the batches, and what the imports hold. */
export function Overview() {
  const say = useSay();
  const { lang } = useLocale();
  const { state } = useDemo();
  const demo = useDemoPeople();
  const batches = state.diBatches;
  const people = useMemo(() => overlayPeople(demo, batches),
    [demo, batches]);
  const held = useMemo(() => [...balancesHeld(batches)], [batches]);
  const live = batches.filter((x) => x.status !== "rolled-back");
  const rolled = batches.length - live.length;
  const perBatch = (k: "people" | "balances") => live.filter((x) =>
    x.kind === k).map((x) => ({ no: x.no, n: x.kind === "people"
    ? x.people.length : x.balances.length }));
  const nameOf = new Map(demo.map((p) => [keyOf(p.id), p.nameEn]));
  return (
    <div className={s.frame}>
      <PageHead title={say("title")} lede={say("lede")}
        actions={<a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("dimport", "settings")}>{say("settingsLink")}</a>} />
      <div className={s.row}>
        <a className={`${b.btn} ${b.primary}`} data-testid="di-go-people"
          href={hrefOf("dimport", "people")}>{say("peopleFile")}</a>
        <a className={`${b.btn} ${b.secondary}`} data-testid="di-go-balances"
          href={hrefOf("dimport", "balances")}>{say("balancesFile")}</a>
      </div>
      <div className={s.cards}>
        <div className={s.tile} data-testid="di-live">
          <StatTile label={say("liveBatches")} value={live.length}
            icon={ListChecks} sub={<ExplainLink
              explanation={batchExplain(lang, "live", batches)}>
              {say("why")}</ExplainLink>} />
        </div>
        <div className={s.tile} data-testid="di-rolled">
          <StatTile label={say("rolledBack")} value={rolled}
            icon={CircleDashed} sub={<ExplainLink
              explanation={batchExplain(lang, "rolled", batches)}>
              {say("why")}</ExplainLink>} />
        </div>
        <div className={s.tile} data-testid="di-people-held">
          <StatTile label={say("importedPeople")} value={people.length}
            icon={Users} sub={<ExplainLink explanation={heldExplain(lang,
              "people", perBatch("people"), people.length)}>{say("why")}
            </ExplainLink>} />
        </div>
        <div className={s.tile} data-testid="di-balances-held">
          <StatTile label={say("balanceRows")} value={held.length}
            icon={Wallet} sub={<ExplainLink explanation={heldExplain(lang,
              "balances", perBatch("balances"), held.length)}>
              {say("why")}</ExplainLink>} />
        </div>
      </div>
      <Card as="section" labelledBy="di-batches" container>
        <SectionHeader id="di-batches" title={say("batches")} />
        {batches.length === 0
          ? (
            <div data-testid="di-none">
              <Guide title={say("none")} why={say("noneWhy")}
                steps={[say("noneS1"), say("noneS2"), say("noneS3")]} />
            </div>) : (
            <ul className={s.list}>
              {[...batches].reverse().map((x) => (
                <li key={x.no}>
                  <RowLink href={hrefOf("dimport", "batch", String(x.no))}
                    className={s.line}>
                    <strong>{sayIn(lang, "batchLine", { no: x.no,
                      kind: sayIn(lang, x.kind === "people"
                        ? "kindPeople" : "kindBalances"),
                      when: formatDate(x.on, lang) })}</strong>
                    <span className={s.muted}>{sayIn(lang,
                      x.status === "live" ? "stLive"
                        : x.status === "pending" ? "stPending"
                          : "stRolled")}</span>
                  </RowLink>
                </li>))}
            </ul>)}
      </Card>
      {people.length > 0 && (
        <Card as="section" labelledBy="di-overlay" informational>
          <SectionHeader id="di-overlay" title={say("overlayHead")} />
          <p className={s.muted}>{say("overlayNote")}</p>
          <div className={s.scroll}>
            <table className={s.table} data-testid="di-overlay">
              <thead><tr><th>{say("colId")}</th><th>{say("colName")}</th>
                <th>{say("f.department")}</th><th>{say("f.iban")}</th></tr>
              </thead>
              <tbody>
                {people.map((p) => (
                  <tr key={p.key}>
                    <td>{p.id}</td>
                    <td>{lang === "ar" ? p.fields.nameAr ?? p.fields.nameEn
                      : p.fields.nameEn ?? p.fields.nameAr ??
                        nameOf.get(p.key)}</td>
                    <td>{p.fields.department ?? ""}</td>
                    <td>{p.fields.iban === undefined ? ""
                      : maskIban(p.fields.iban)}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>
        </Card>)}
      {held.length > 0 && (
        <Card as="section" labelledBy="di-held" informational>
          <SectionHeader id="di-held" title={say("balancesHead")} />
          <div className={s.scroll}>
            <table className={s.table} data-testid="di-held">
              <thead><tr><th>{say("colId")}</th>
                <th className={s.end}>{say("colGross")}</th>
                <th className={s.end}>{say("colDeductions")}</th>
                <th className={s.end}>{say("colLeave")}</th>
                <th className={s.end}>{say("colGratuity")}</th></tr></thead>
              <tbody>
                {held.map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td className={s.end}><Money value={toFils(v.ytdGross)}
                      tween={false} /></td>
                    <td className={s.end}><Money
                      value={toFils(v.ytdDeductions)} tween={false} /></td>
                    <td className={s.end}>{daysPlain(v.leaveDays)}</td>
                    <td className={s.end}><Money value={toFils(v.gratuity)}
                      tween={false} /></td>
                  </tr>))}
              </tbody>
            </table>
          </div>
        </Card>)}
      <PageFoot />
    </div>
  );
}
