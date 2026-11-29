import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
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
  onClosed?(): void }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [open, setOpen] = useState(p.autoOpen === true);
  const row = p.row;
  const active = activeCaseFor(data, state, row.id);
  const assigned = assignedPro(data, state);
  const [proId, setProId] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [deadline, setDeadline] = useState<string | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);
  if (state.role !== "hr") return null;
  if (active !== undefined && sentId === null) {
    return <a className={`${b.btn} ${b.quiet}`}
      href={caseHref(active.case.id)}>Open PRO case</a>;
  }
  if (assigned === null) {
    return (
      <span className={s.row}>
        <button type="button" className={`${b.btn} ${b.quiet}`} disabled>
          Share with PRO</button>
        <a className={s.meta} href={hrefOf("setup", "pro")}>
          No PRO is assigned. Set one in Setup.</a>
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
    toast.show(`Shared with ${pro.name}. Case ${ref}.`,
      () => { dispatch({ type: "pro-unshare", caseId: `pc-${seq}` });
        setSentId(null); });
  };
  const close = (): void => { setOpen(false); setSentId(null);
    setNote(null); setDeadline(null); setProId(null); p.onClosed?.(); };
  return (
    <>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => setOpen(true)}>Share with PRO</button>
      <Sheet open={open} title="Share with PRO" onClose={close}>
        <div className={s.stack}>
          <Facts items={[
            ["Case reference", ref], ["Request", pkg.requestType],
            ["Who or what", pkg.holder],
            ["Paper", `${pkg.paper.kind}, ${pkg.paper.number}`],
            ["Issued", dayText(pkg.paper.issuedOn, "en")],
            ["Ends", `${dayText(pkg.paper.expiresOn, "en")} ` +
              `(${pkg.paper.when.toLowerCase()})`],
            ["Urgency", pkg.urgencyWord],
          ]} />
          {pkg.person !== null && <Facts items={[
            ["Employee", pkg.person.name],
            ["Nationality", pkg.person.nationality],
            ["Job title", pkg.person.jobTitle],
            ["Passport number", pkg.person.passportNumber],
            ["Sponsor", pkg.person.sponsor],
            ["Contact", pkg.person.contact],
          ]} />}
          <div className={s.block}>
            <h3>Required documents</h3>
            <p className={s.meta}>Files already on record are attached by
              themselves. {missing(pkg).length === 0 ? "Nothing is missing."
                : `${missing(pkg).length} still to come.`}</p>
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
                    ? " (suggested)" : ""}</option>
              ))}
            </select>
          </div>
          <div className={s.field}>
            <label htmlFor="share-deadline">Needed by</label>
            <input id="share-deadline" type="date" value={asked}
              disabled={sentId !== null}
              onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <div className={s.field}>
            <label htmlFor="share-note">Note from HR</label>
            <textarea id="share-note" value={text}
              disabled={sentId !== null}
              onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className={s.block}>
            <h3>Reminders, automatic</h3>
            <Reminders list={reminderPlan(asked, data.expiry.asOf,
              "shared")} />
          </div>
          <section className={s.email} aria-label="Email preview">
            <span className={s.meta}>To: {email.to}</span>
            <span className={s.meta}>Subject: {email.subject}</span>
            <pre>{email.body}</pre>
          </section>
          <p className={s.note}>{data.pro.note}</p>
          {sentId === null ? (
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={send}>Send to PRO</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={close}>Cancel</button>
            </span>
          ) : (
            <span className={s.row}>
              <span className={s.line}>Shared with {pro.name}.</span>
              <a className={`${b.btn} ${b.primary}`}
                href={portalHash(token)}>Open as the PRO (demo)</a>
              <a className={`${b.btn} ${b.secondary}`}
                href={caseHref(sentId)}>Open the case</a>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => { dispatch({ type: "pro-unshare",
                  caseId: sentId }); setSentId(null); }}>
                Undo the share</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={close}>Close</button>
            </span>
          )}
        </div>
      </Sheet>
    </>
  );
}
