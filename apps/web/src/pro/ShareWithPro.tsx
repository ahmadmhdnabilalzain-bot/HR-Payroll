import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { dayText } from "../people/words";
import type { ExpiryView } from "../people/expiry/model";
import b from "../ui/button.module.css";
import { Sheet } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { DocList, Facts, Reminders } from "./Bits";
import {
  activeCaseFor,
  assignedPro,
  buildEmail,
  buildPackage,
  caseHref,
  missing,
  portalHash,
  reminderPlan,
  withProLine,
} from "./model";
import s from "./pro.module.css";

/** "With PRO: <name>, since <date>" on an expiry row, with its link. */
export function WithProLine(p: { row: ExpiryView }) {
  const { data, state } = useDemo();
  const c = activeCaseFor(data, state, p.row.id);
  if (c === undefined) return null;
  return <a className={s.meta} href={caseHref(c.case.id)}>
    {withProLine(c)}</a>;
}

/** The note HR would write anyway, prefilled from what is missing. */
function suggestedNote(row: ExpiryView, gaps: string[]): string {
  const base = `Please renew before ${row.display.kind.toLowerCase()} ` +
    "ends and keep us posted here.";
  return gaps.length === 0 ? base : `${base} Still to come from us: ` +
    `${gaps.join(", ").toLowerCase()}.`;
}

/**
 * "Share with PRO" on an expiry row or record. It opens a sheet with
 * the whole case package built from the data (nothing to type unless HR
 * wants to add a note), the email exactly as the PRO would get it and
 * "Send to PRO". Disabled, with the reason beside it, when no PRO is
 * assigned. Nothing is sent: the note says so.
 */
export function ShareWithPro(p: { row: ExpiryView; autoOpen?: boolean;
  /** The row's person (or paper): names the buttons "... for <name>". */
  who?: string; onClosed?(): void }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const [open, setOpen] = useState(p.autoOpen === true);
  const row = p.row;
  const active = activeCaseFor(data, state, row.id);
  const assigned = assignedPro(data, state);
  const [proId, setProId] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [deadline, setDeadline] = useState<string | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);
  // With `who`, a button's name carries the person: "Share with PRO for X".
  const named = (what: string): string | undefined => p.who === undefined
    ? undefined : t("swPeopleRest.expAriaFor", { what, name: p.who });
  if (state.role !== "hr") return null;
  if (active !== undefined && sentId === null) {
    return <a className={`${b.btn} ${b.quiet}`}
      href={caseHref(active.case.id)}
      aria-label={named(t("swProMeDocs.proShareOpenCase"))}>
      {t("swProMeDocs.proShareOpenCase")}</a>;
  }
  if (assigned === null) {
    return (
      <span className={s.row}>
        <button type="button" className={`${b.btn} ${b.quiet}`} disabled
          aria-label={named(t("swProMeDocs.proShareTitle"))}>
          {t("swProMeDocs.proShareTitle")}</button>
        <a className={s.meta} href={hrefOf("setup", "pro")}>
          {t("swProMeDocs.proShareNoPro")}</a>
      </span>
    );
  }
  const pro = data.pro.directory.find((x) => x.id === (proId ??
    data.pro.suggest(row.kind, assigned.id).id)) ?? assigned;
  const sent = sentId !== null ? active?.case : undefined;
  const seq = sent?.seq ?? state.nextPro;
  const token = sent?.token ?? data.pro.token(row.id, seq);
  const ref = sent?.ref ?? data.pro.reference(seq);
  const base = typeof location === "undefined" ? ""
    : location.href.split("#")[0] ?? "";
  const plain = buildPackage(data, row, { ref, note: "" });
  const text = note ?? suggestedNote(row, missing(plain).map((x) => x.label));
  const asked = deadline ?? data.pro.deadline(row);
  const pkg = buildPackage(data, row, { ref, note: text, deadline: asked });
  const me = data.employee(personFor(data, state.role)).name.en;
  const email = buildEmail(pkg, pro, `${base}${portalHash(token)}`,
    { name: me, role: "HR" }, data.companyName.en);
  const send = (): void => {
    dispatch({ type: "pro-share", draft: { seq, token, ref,
      rowId: row.id, pro, sharedBy: personFor(data, state.role),
      sharedRole: state.role, sharedOn: data.expiry.asOf, note: text,
      deadline: asked, urgency: data.pro.urgency(row.daysLeft),
      requestType: pkg.requestType } });
    setSentId(`pc-${seq}`);
    toast.show(t("swProMeDocs.proShareToast", { name: pro.name, ref }),
      () => { dispatch({ type: "pro-unshare", caseId: `pc-${seq}` });
        setSentId(null); });
  };
  const close = (): void => { setOpen(false); setSentId(null);
    setNote(null); setDeadline(null); setProId(null); p.onClosed?.(); };
  return (
    <>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        aria-label={named(t("swProMeDocs.proShareTitle"))}
        onClick={() => setOpen(true)}>
        {t("swProMeDocs.proShareTitle")}</button>
      <Sheet open={open} title={t("swProMeDocs.proShareTitle")}
        onClose={close}>
        <div className={s.stack}>
          <Facts items={[
            [t("swProMeDocs.proShareRef"), ref],
            [t("swProMeDocs.proFactRequest"), pkg.requestType],
            [t("swProMeDocs.proShareWho"), pkg.holder],
            [t("swProMeDocs.proFactPaper"),
              `${pkg.paper.kind}, ${pkg.paper.number}`],
            [t("swProMeDocs.proFactIssued"),
              dayText(pkg.paper.issuedOn, "en")],
            [t("swProMeDocs.proFactEnds"),
              `${dayText(pkg.paper.expiresOn, "en")} ` +
              `(${pkg.paper.when.toLowerCase()})`],
            [t("swProMeDocs.proFactUrgency"), pkg.urgencyWord],
          ]} />
          {pkg.person !== null && <Facts items={[
            [t("swProMeDocs.proFactEmployee"), pkg.person.name],
            [t("swProMeDocs.proFactNationality"), pkg.person.nationality],
            [t("swProMeDocs.proFactJobTitle"), pkg.person.jobTitle],
            [t("swProMeDocs.proFactPassport"), pkg.person.passportNumber],
            [t("swProMeDocs.proFactSponsor"), pkg.person.sponsor],
            [t("swProMeDocs.proFactContact"), pkg.person.contact],
          ]} />}
          <div className={s.block}>
            <h3>{t("swProMeDocs.proDocsAria")}</h3>
            <p className={s.meta}>{missing(pkg).length === 0
              ? t("swProMeDocs.proShareFilesNone")
              : t("swProMeDocs.proShareFilesSome",
                { n: missing(pkg).length })}</p>
            <DocList docs={pkg.docs} />
          </div>
          <div className={s.field}>
            <label htmlFor="share-pro">PRO</label>
            <select id="share-pro" value={pro.id}
              disabled={sentId !== null}
              onChange={(e) => setProId(e.target.value)}>
              {data.pro.directory.map((x) => (
                <option key={x.id} value={x.id}>{x.name}
                  {x.id === data.pro.suggest(row.kind, assigned.id).id
                    ? ` ${t("swProMeDocs.proShareSuggested")}` : ""}</option>
              ))}
            </select>
          </div>
          <div className={s.field}>
            <label htmlFor="share-deadline">
              {t("swProMeDocs.proNeededBy")}</label>
            <input id="share-deadline" type="date" value={asked}
              disabled={sentId !== null}
              onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <div className={s.field}>
            <label htmlFor="share-note">{t("swProMeDocs.proFactNote")}</label>
            <textarea id="share-note" value={text}
              disabled={sentId !== null}
              onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className={s.block}>
            <h3>{t("swProMeDocs.proRemindersTitle")}</h3>
            <Reminders list={reminderPlan(asked, data.expiry.asOf,
              "shared")} />
          </div>
          <section className={s.email}
            aria-label={t("swProMeDocs.proShareEmailAria")}>
            <span className={s.meta}>
              {t("swProMeDocs.proEmailTo", { to: email.to })}</span>
            <span className={s.meta}>
              {t("swProMeDocs.proEmailSubject", { subject: email.subject })}
            </span>
            <pre>{email.body}</pre>
          </section>
          <p className={s.note}>{data.pro.note}</p>
          {sentId === null ? (
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={send}>{t("swProMeDocs.proShareSend")}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={close}>{t("swProMeDocs.meCancel")}</button>
            </span>
          ) : (
            <span className={s.row}>
              <span className={s.line}>
                {t("swProMeDocs.proShareShared", { name: pro.name })}</span>
              <a className={`${b.btn} ${b.primary}`}
                href={portalHash(token)}>
                {t("swProMeDocs.proOpenAsPro")}</a>
              <a className={`${b.btn} ${b.secondary}`}
                href={caseHref(sentId)}>
                {t("swProMeDocs.proShareOpenTheCase")}</a>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => { dispatch({ type: "pro-unshare",
                  caseId: sentId }); setSentId(null); }}>
                {t("swProMeDocs.proShareUndo")}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={close}>{t("swProMeDocs.meClose")}</button>
            </span>
          )}
        </div>
      </Sheet>
    </>
  );
}
