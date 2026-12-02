import {
  ALLOWANCE_TERMS,
  balanceFor,
  claimRefusal,
  DEPENDANTS,
  DEP_SEED_CLAIMS,
  FAMILY_RULES_NOTE,
  renewalsDue,
  sponsorBlockers,
  type AllowanceClaim,
} from "../data";
import { typedFils } from "../money";
import { useMemo, useState } from "react";
import { useDemo } from "../../../demo/state";
import { nextTaskId } from "../../../demo/tasks-state";
import { useLocale } from "../../../i18n/LocaleProvider";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { Money } from "../../../ui/Money";
import { Card, SectionHeader, StatusChip } from "../../../ui/kit";
import { Empty, PageHead } from "../../../ui/templates";
import { canAct } from "../access";
import { Basis, Btn, Chip, Guard, Note, useDay } from "../parts";
import { ofKind, useIp } from "../store";
import s from "../ip.module.css";
import d from "./Dependants.module.css";

/**
 * `#/intel-pay/dependants`: the register of dependants with their visa
 * and Emirates ID dates (also in the one expiry feed), renewals started
 * early as tasks that go to the PRO from the expiring-papers list, and
 * claims against the school and air-ticket allowances with the balance
 * left. An employee sees only their own family; HR sees all.
 */
export function Dependants() {
  return <Guard page="dependants"><Body /></Guard>;
}

function Body() {
  const ip = useIp();
  const { t } = useLocale();
  const { c, viewer, log, settings } = ip;
  const day = useDay();
  const { dispatch, state } = useDemo();
  const own = viewer.role === "employee";
  const sponsors = [...new Set(DEPENDANTS.map((x) => x.sponsorId))];
  const [pick, setPick] = useState(own ? viewer.me : sponsors[0]!);
  const sponsor = own ? viewer.me : pick;
  const mine = DEPENDANTS.filter((x) => x.sponsorId === sponsor);
  const claims: AllowanceClaim[] = useMemo(() => [...DEP_SEED_CLAIMS,
    ...ofKind(log, "dep-claim").map((e): AllowanceClaim => ({
      id: `ac-new-${String(e.seq)}`, sponsorId: e.sponsorId,
      depId: e.depId === "family" ? null : e.depId,
      allowance: e.allowance, amount: e.amount, on: e.on, note: e.note }))],
  [log]);
  const bal = balanceFor(c, sponsor, claims, ip.today);
  const due = renewalsDue(c, settings.renewalLeadDays, ip.today)
    .filter((x) => mine.some((m) => m.id === x.depId));
  const started = ofKind(log, "dep-renewal");
  const blockers = sponsorBlockers(c, ip.today);
  const hr = viewer.role === "hr" && canAct(viewer);
  const start = (depId: string, docKind: "visa" | "eid", label: string)
    : void => {
    const hrId = ip.data.people.personas().hrId;
    const taskId = nextTaskId(state);
    dispatch({ type: "task-assign", draft: { title: `Start renewal: ${
      label}`, assigneeId: hrId, assignerId: viewer.me, dueDate: ip.today,
    linkedTo: null, createdBy: viewer.me, createdOn: ip.today,
    note: "Share it with the PRO from the expiring papers list " +
      "(#/people/papers/expiring)." } });
    ip.step({ kind: "dep-renewal", depId, docKind, taskId },
      "Renewal task made. Share it with the PRO from the expiring papers");
  };
  const nBlock = own ? 0 : blockers.length;
  const word = nBlock > 0
    ? { word: t("swW2E.depStops", { count: nBlock }),
      tone: "warning" as const }
    : due.length > 0
      ? { word: t("swW2E.depToRenew", { n: String(due.length) }) }
      : { word: t("swW2E.depUpToDate"), tone: "success" as const };
  return (
    <section className={s.page} aria-labelledby="ip-dep">
      <PageHead id="ip-dep" title={t("swIntelPay.pageDependants")}
        state={word}
        lede={t("swIntelPay.depLede", { days: settings.renewalLeadDays })}
        actions={bal === null ? null : <DownloadDoc filename="dependants"
          doc={() => ({ kind: "report",
            title: t("swIntelPay.pageDependants"),
            sections: [{ table: { columns: [t("swIntelPay.depColRelation"),
              t("swIntelPay.depColVisaEnds"), t("swIntelPay.depColEidEnds")],
            rows: mine.map((x) => [x.relation,
              x.visaEndsOn, x.eidEndsOn]) } },
            { heading: t("swIntelPay.depAllowancesLeft"), table: {
              columns: [t("swIntelPay.depColAllowance"),
                t("swIntelPay.depColLeft")],
              rows: [...bal.school.map((x) => [
                t("swIntelPay.depSchoolNamed", { name: x.name }),
                { fils: x.left }]),
              [t("swIntelPay.depAirTickets"), t("swIntelPay.depOfLeft", {
                rest: bal.tickets.left, allowed: bal.tickets.allowed })]] } },
            { heading: t("swIntelPay.basis"),
              paragraphs: [FAMILY_RULES_NOTE] }] })} />} />
      {own ? null : (
        <div className={s.field}>
          <label htmlFor="ip-dep-who">{t("swIntelPay.depSponsor")}</label>
          <select id="ip-dep-who" className={s.select} value={pick}
            onChange={(e) => setPick(e.target.value)}>
            {sponsors.map((id) => <option key={id} value={id}>
              {ip.name(id)}</option>)}
          </select>
        </div>)}
      {!own && blockers.length > 0 ? (
        <Note role="alert">
          <strong>{t("swIntelPay.depBlocker")}</strong>
          <ul className={s.list}>{blockers.map((b) => (
            <li key={b.sponsorId}>{b.text}</li>))}</ul>
        </Note>) : null}
      {mine.length === 0 ? <Empty compact title={t("swW2E.depNoneTitle")}
        why={t("swW2E.depNoneWhy")} /> : (
        <Card as="section" labelledBy="ip-dep-reg" pad="md" container>
          <SectionHeader level={2} id="ip-dep-reg"
            title={t("swIntelPay.depRegister")} />
          <div className={s.stack}>
          <div className={s.tableWrap}>
            <table className={`${s.table} ${d.register}`}>
              <caption className="visually-hidden">
                {t("swIntelPay.depCaption")}</caption>
              <thead><tr><th scope="col">{t("swIntelPay.depColDependant")}</th>
                <th scope="col">{t("swIntelPay.depColVisaEnds")}</th>
                <th scope="col">{t("swIntelPay.depColEidEnds")}</th>
                <th scope="col">{t("swIntelPay.depColRenewal")}</th>
              </tr></thead>
              <tbody>
                {mine.map((x) => {
                  const rs = due.filter((r) => r.depId === x.id);
                  return (
                    <tr key={x.id}>
                      <td>{x.name} <Chip>{x.relation}</Chip></td>
                      <td>{day(x.visaEndsOn)}</td>
                      <td>{day(x.eidEndsOn)}</td>
                      <td>
                        {rs.map((r) => {
                          const done = started.find((e) => e.depId === x.id
                            && e.docKind === r.docKind);
                          return (
                            <div key={r.docKind} className={s.row}>
                              <span>{t(r.docKind === "visa"
                                ? "swIntelPay.depDocVisa"
                                : "swIntelPay.depDocId")}:
                                {" "}{day(r.startOn)}{r.daysToStart > 0
                                  ? t("swIntelPay.depInDays",
                                    { count: r.daysToStart }) : ""}</span>
                              {done !== undefined ? <>
                                <StatusChip tone="positive" quiet>
                                  {t("swIntelPay.taskMade")}</StatusChip>
                                {hr ? <Btn label={t("swIntelPay.undo")}
                                  onClick={() => ip.undo(done.seq)} />
                                  : null}</>
                                : hr ? <Btn label={t("swIntelPay.depStartNow")}
                                  onClick={() =>
                                  start(x.id, r.docKind, `${x.name}'s ${
                                    r.docKind === "visa" ? "residence visa"
                                      : "Emirates ID"}`)} /> : null}
                            </div>);
                        })}
                      </td>
                    </tr>);
                })}
              </tbody>
            </table>
          </div>
          <p className={s.muted}>{t("swIntelPay.depDatesAlso")}
            {" "}<a href="#/people/papers/expiring">
              {t("swIntelPay.depOpenIt")}</a>.</p>
          </div>
        </Card>)}
      {bal === null ? <Empty compact title={t("swW2E.depNoTermsTitle")}
        why={t("swW2E.depNoTermsWhy")} />
        : <Allowances sponsor={sponsor} claims={claims} own={own} />}
      <Basis>{`${FAMILY_RULES_NOTE} Terms from the contract: ${
        ALLOWANCE_TERMS.find((a) => a.sponsorId === sponsor)?.clause
        ?? "none entered"}.`}</Basis>
    </section>
  );
}

function Allowances(p: { sponsor: string; claims: AllowanceClaim[];
  own: boolean }) {
  const ip = useIp();
  const { t } = useLocale();
  const day = useDay();
  const b = balanceFor(ip.c, p.sponsor, p.claims, ip.today)!;
  const [kind, setKind] = useState<"school" | "ticket">("school");
  const [child, setChild] = useState(b.school[0]?.depId ?? "");
  const [amt, setAmt] = useState("");
  const [note, setNote] = useState("");
  const parsed = /^\d+(\.\d{1,2})?$/.test(amt.trim())
    ? typedFils(amt.trim()) : null;
  const refusal = parsed === null ? null : claimRefusal(b, kind,
    kind === "school" ? child : null, parsed);
  const canClaim = canAct(ip.viewer) && (p.own || ip.viewer.role === "hr");
  const mine = ofKind(ip.log, "dep-claim");
  return (
    <Card as="section" labelledBy="ip-dep-al" pad="md" container>
      <SectionHeader level={2} id="ip-dep-al"
        title={t("swIntelPay.depAllowances")} />
      <div className={s.stack}>
      <p className={s.muted}>{t("swIntelPay.depAllowancesLede")}</p>
      <ul className={s.cards}>
        {b.school.map((x) => (
          // Information only: the balance left; claims are below.
          <Card as="li" variant="flat" pad="md" key={x.depId} informational>
            <SectionHeader level={3} title={t("swIntelPay.depSchoolNamed",
              { name: x.name })} action={(
              <span className={s.row}><Chip>{t("swIntelPay.depAllowed")} <Money
                value={x.cap} size="sm" /></Chip><Chip>{t(
                "swIntelPay.depColLeft")} <Money value={x.left}
                size="sm" /></Chip></span>)} />
          </Card>))}
        <Card as="li" variant="flat" pad="md" informational>
          <SectionHeader level={3} title={t("swIntelPay.depAirTickets")}
            action={(
            <span className={s.row}><Chip>{t("swIntelPay.depOfLeftTail", {
              rest: b.tickets.left, allowed: b.tickets.allowed })}</Chip>
            <Chip>{t("swIntelPay.depUpTo")} <Money
              value={b.tickets.ticketMax} size="sm" /> {t(
              "swIntelPay.depEach")}</Chip></span>)} />
        </Card>
      </ul>
      {canClaim ? (
        <div className={s.form}>
          <div className={s.field}><label htmlFor="ip-cl-kind">
            {t("swIntelPay.depClaimFor")}</label>
            <select id="ip-cl-kind" className={s.select} value={kind}
              onChange={(e) => setKind(e.target.value as "school" | "ticket")}>
              <option value="school">{t("swIntelPay.depSchool")}</option>
              <option value="ticket">{t("swIntelPay.depAirTicketOne")}</option>
            </select></div>
          {kind === "school" ? (
            <div className={s.field}><label htmlFor="ip-cl-child">
              {t("swIntelPay.depChild")}</label>
              <select id="ip-cl-child" className={s.select} value={child}
                onChange={(e) => setChild(e.target.value)}>
                {b.school.map((x) => <option key={x.depId} value={x.depId}>
                  {x.name}</option>)}
              </select></div>) : null}
          <div className={s.field}><label htmlFor="ip-cl-amt">
            {t("swIntelPay.depAmount")}</label>
            <input id="ip-cl-amt" className={s.input} inputMode="decimal"
              value={amt} onChange={(e) => setAmt(e.target.value)} /></div>
          <div className={s.field}><label htmlFor="ip-cl-note">
            {t("swIntelPay.depNote")}</label>
            <input id="ip-cl-note" className={s.input} value={note}
              onChange={(e) => setNote(e.target.value)} /></div>
          <Btn kind="primary" label={t("swIntelPay.depRecord")} disabled={
            parsed === null || refusal !== null || note.trim() === ""}
          onClick={() => {
            if (parsed === null) return;
            ip.step({ kind: "dep-claim", sponsorId: p.sponsor,
              depId: kind === "school" ? child
              : "family", allowance: kind, amount: parsed,
            note: note.trim() }, "Claim recorded");
            setAmt(""); setNote("");
          }} />
          {refusal === null ? null : <Note role="alert">
            {refusal}</Note>}
        </div>) : null}
      <SectionHeader level={3} title={t("swIntelPay.depClaimsYear")} />
      <ul className={s.list}>
        {p.claims.filter((x) => x.sponsorId === p.sponsor).map((x) => {
          const logged = mine.find((e) => `ac-new-${String(e.seq)}` === x.id);
          return (
            <li key={x.id} className={s.item}>
              <span>{x.allowance === "school" ? t("swIntelPay.depSchool")
                : t("swIntelPay.depAirTicket")
              }: <Money value={x.amount} size="sm" />. {x.note}</span>
              <span className={s.muted}>{day(x.on)}{" "}
                {logged !== undefined && canAct(ip.viewer) ? (
                  <Btn label={t("swIntelPay.undo")}
                    onClick={() => ip.undo(logged.seq)} />)
                  : null}</span></li>);
        })}
      </ul>
      </div>
    </Card>
  );
}
