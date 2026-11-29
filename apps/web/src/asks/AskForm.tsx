import { useState } from "react";
import type { AskField } from "../demo/data/signing-types";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { NotFound } from "../people/papers/Outside";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { routeText } from "./Catalogue";
import {
  chainFor,
  firstChoices,
  mayRequest,
  maySeePay,
  templateById,
} from "./model";
import { DownloadPdf } from "../pdf";
import { letterDocPdf } from "../pdf/letter";
import { ChainSteps, LetterView, type LetterDoc } from "./parts";
import s from "./asks.module.css";

const LIST = hrefOf("me", "ask");

/**
 * One request type's form: the requester's own record, prefilled and
 * read only; the template's drop-downs (purpose, embassy, bank,
 * addressee, system); who signs it, in order; and the letter as it
 * will read. Send freezes the chain on the request.
 */
export function AskForm(p: { templateId: string }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const tpl = templateById(data, state, p.templateId);
  const [choices, setChoices] = useState<Partial<Record<AskField,
    string>>>(() => tpl === null ? {} : firstChoices(data, tpl));
  if (tpl === null || !mayRequest(data, tpl, me)) {
    return <NotFound what="request" back="Request something" href={LIST} />;
  }
  const r = data.signing.record(me);
  const chain = chainFor(data, state, tpl.signing, me);
  const addressee = data.signing.addressee(choices);
  const pay = tpl.showsPay && maySeePay(data, state.role, me);
  const send = (): void => {
    if (chain.steps.length === 0) return;
    dispatch({ type: "ask-new", draft: { templateId: tpl.id,
      name: tpl.name, body: tpl.body, letterhead: tpl.letterhead,
      showsPay: tpl.showsPay, type: tpl.signing, employeeId: me, choices,
      addressee, chain: chain.steps, workingDays: tpl.turnaroundDays ??
        chain.workingDays, sentOn: data.signing.asOf, by: me,
      role: state.role } });
    toast.show(`Sent to ${chain.steps[0]!.name}.`);
    navigate("me", "ask", `ask-${state.nextAsk}`);
  };
  const preview: LetterDoc = { name: tpl.name, body: tpl.body,
    letterhead: tpl.letterhead, showsPay: tpl.showsPay,
    employeeId: me, choices, addressee, on: data.signing.asOf,
    chain: chain.steps, signed: [], draft: true };
  const facts: [string, string][] = [["Name", r.name],
    ["Employee number", r.number], ["Job title", r.jobTitle],
    ["Grade", r.grade], ["Joined", r.joiningDate],
    ["Nationality", r.nationality], ["Passport", r.passport],
    ["Emirates ID", r.emiratesId]];
  return (
    <div className={`${s.page} ${s.frame}`}>
      <PageHead title={tpl.name} lede={tpl.summary}
        back={{ label: "Request something", href: LIST }} />
      <div className={s.split}>
        <div className={s.form}>
          <section className={s.form} aria-labelledby="ask-you">
            <h2 id="ask-you" className={s.sectionTitle}>About you</h2>
            <p className={s.muted}>From your record. Ask HR to change
              anything that is wrong.</p>
            <dl className={s.facts}>
              {facts.map(([k, v]) => (
                <div key={k} className={s.factRow}>
                  <dt>{k}</dt><dd>{v}</dd></div>))}
              {tpl.showsPay && (
                <div className={s.factRow}><dt>Monthly salary</dt>
                  <dd>{pay ? "Shown on the letter" : "Not shown to you"}
                  </dd></div>)}
            </dl>
          </section>
          <section className={s.form} aria-labelledby="ask-choose">
            <h2 id="ask-choose" className={s.sectionTitle}>Choose</h2>
            {tpl.fields.map((f) => (
              <label key={f} className={t.field}>
                {data.signing.fieldText[f]}
                <select value={choices[f] ?? ""} onChange={(e) =>
                  setChoices((c) => ({ ...c, [f]: e.target.value }))}>
                  {data.signing.options(f, tpl.signing).map((o) => (
                    <option key={o} value={o}>{o}</option>))}
                </select>
              </label>
            ))}
          </section>
          <section className={s.form} aria-labelledby="ask-route">
            <h2 id="ask-route" className={s.sectionTitle}>Who signs</h2>
            <p className={s.route}>{routeText(data, chain,
              tpl.turnaroundDays)}</p>
            <ChainSteps chain={chain.steps} current={1} />
            {chain.warnings.map((w) => (
              <p key={w} className={s.warn}>{w}</p>))}
          </section>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={chain.steps.length === 0} onClick={send}>
              Send to {chain.steps[0]?.name ?? "HR"}</button>
            <a className={`${b.btn} ${b.quiet}`} href={LIST}>Cancel</a>
          </div>
        </div>
        {tpl.signing !== "access" ? (
          <section aria-label="Preview">
            <LetterView doc={preview} />
            <div className={s.actions}>
              <DownloadPdf menu={false} label="Download preview PDF"
                doc={() => letterDocPdf(data, state.role, preview)} />
            </div>
          </section>
        ) : (
          <section aria-label="Summary" className={s.form}>
            <h2 className={s.sectionTitle}>What IT will set up</h2>
            <p>{choices.level ?? ""}: {choices.system ?? ""}, for{" "}
              {(choices.purpose ?? "").toLowerCase()}.</p>
            <p className={s.muted}>IT sets up the access after the last
              sign-off.</p>
          </section>
        )}
      </div>
      <PageFoot />
    </div>
  );
}
