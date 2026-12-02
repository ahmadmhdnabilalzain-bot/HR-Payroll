import { type FormEvent, useState } from "react";
import { personFor } from "../demo/time-off";
import { useDemo } from "../demo/state";
import { Button } from "../ui/Button";
import {
  Card,
  type KitTone,
  ProgressBar,
  SectionHeader,
  StatusChip,
} from "../ui/kit";
import { PageHead } from "../ui/templates";
import { docName, kindWord, stateWord } from "./labels";
import { joinerName, openJoinerPack, standardTemplate } from "./joiner";
import {
  checkPersonal,
  type DocState,
  type JoinerView,
  type PersonalDetails,
  ibanLast4,
  joinerView,
} from "./model";
import { type WordKey, useW } from "./words";
import s from "./board.module.css";

/** The mark and tint of each paper's state; the word says it too. */
const DOC_TONE: Record<DocState, KitTone> = { missing: "attention",
  uploaded: "info", verified: "positive", rejected: "critical" };

/**
 * `#/preboarding/join/<token>`: the joiner's private page. It opens
 * outside the shell, so the link is the access. Every refusal (switch
 * off, unknown token, stopped, expired) shows the same one page.
 */
export function Joiner({ token }: { token: string }) {
  const { data, state } = useDemo();
  const pack = openJoinerPack(state, token, data.people.asOf);
  if (pack === null) return <Refused />;
  const hr = data.people.person(personFor(data, "hr"));
  const view = joinerView(pack, standardTemplate(), {
    joinerName: joinerName(data, pack.joinerId),
    contact: { name: hr?.name.en ?? "", role: hr?.role.en ?? "" },
  });
  return <JoinerPage id={pack.id} view={view} />;
}

function Refused() {
  const w = useW();
  return (
    <div className={s.page}>
      <PageHead title={w("refusedTitle")} lede={w("refusedBody")} />
    </div>
  );
}

function JoinerPage({ id, view }: { id: string; view: JoinerView }) {
  const w = useW();
  const { data, state, dispatch } = useDemo();
  const on = data.people.asOf;
  const ro = state.readOnly;
  const progressText = w("progress", { done: view.progress.done,
    of: view.progress.required });
  const signText = w("signs", { done: view.signedDocIds.length,
    of: view.signDocIds.length });
  return (
    <div className={s.page}>
      <PageHead title={w("joinWelcome", { name: view.joinerName })}
        lede={w("joinStart", { date: view.startDate })} />
      <Card informational pad="md">
        <div className={s.bars}>
          <ProgressBar label={progressText} max={view.progress.required}
            value={view.progress.done} />
          <ProgressBar label={signText} max={view.signDocIds.length}
            value={view.signedDocIds.length} />
        </div>
        <p className={s.muted}>
          {progressText} · {signText}
        </p>
        <p className={s.muted}>{w("why", { what: w("whyJoiner") })}</p>
      </Card>
      <Card as="section" labelledBy="joiner-docs" pad="md" container>
        <SectionHeader level={2} id="joiner-docs" title={w("docsTitle")} />
        <p className={s.muted}>{w("docsLede")}</p>
        <ul className={s.list}>
          {view.docs.map((d) => (
            <li key={d.kind} className={s.doc}>
              <span>{kindWord(w, d.kind)}: <StatusChip
                tone={DOC_TONE[d.state]}>{stateWord(w, d.state)}
              </StatusChip></span>
              {d.reason !== null && <span className={s.muted}>
                {d.reason}</span>}
              {d.state !== "verified" && (
                <label className={s.field}>
                  {w("uploadPaper", { paper: kindWord(w, d.kind) })}
                  <input type="file" className={s.hit} disabled={ro}
                    onChange={(e) => {
                      const f = e.currentTarget.files?.[0];
                      if (f !== undefined) dispatch({ type: "pre-upload",
                        id, kind: d.kind, fileName: f.name, on });
                    }} />
                </label>
              )}
            </li>
          ))}
        </ul>
        <p className={s.muted}>{w("demoNothing")}</p>
      </Card>
      <PersonalForm id={id} personal={view.personal} />
      <SignForm id={id} view={view} />
      <Card as="section" labelledBy="joiner-dayone" pad="md" informational>
        <SectionHeader level={2} id="joiner-dayone"
          title={w("dayOneTitle")} />
        <p>{w("startOn", { date: view.startDate })}</p>
        <SectionHeader level={3} title={w("bringTitle")} />
        <p className={s.muted}>{w("bringLine")}</p>
        <ul className={s.list}>
          {view.docs.map((d) => <li key={d.kind}>
            {kindWord(w, d.kind)}</li>)}
        </ul>
        <SectionHeader level={3} title={w("contactTitle")} />
        <p>{w("contactLine", { name: view.contact.name,
          role: view.contact.role })}</p>
        <SectionHeader level={3} title={w("planTitle")} />
        <ul className={s.list}>
          {view.plan.map((p) => <li key={`${p.day}-${p.title}`}>
            {w("day", { n: p.day })}: {w("planLine",
              { title: p.title, where: p.where })}</li>)}
        </ul>
      </Card>
    </div>
  );
}

/** The form's fields. The full IBAN is typed here and never dispatched:
 * only its last four digits go into the details. */
type Form = Omit<PersonalDetails, "ibanLast4"> & { iban: string };
type Field = keyof Form;
const FIELDS: { key: Field; word: WordKey }[] = [
  { key: "legalName", word: "fieldLegalName" },
  { key: "preferredName", word: "fieldPreferred" },
  { key: "dateOfBirth", word: "fieldDob" },
  { key: "mobile", word: "fieldMobile" },
  { key: "personalEmail", word: "fieldEmail" },
  { key: "homeAddress", word: "fieldAddress" },
  { key: "emergencyContactName", word: "fieldEmergencyName" },
  { key: "emergencyContactPhone", word: "fieldEmergencyPhone" },
  { key: "bankName", word: "fieldBankName" },
  { key: "accountHolderName", word: "fieldAccountHolder" },
  { key: "iban", word: "fieldIban" },
];

function formOf(p: PersonalDetails | null): Form {
  return { legalName: p?.legalName ?? "", preferredName:
    p?.preferredName ?? "", dateOfBirth: p?.dateOfBirth ?? "",
  mobile: p?.mobile ?? "", personalEmail: p?.personalEmail ?? "",
  homeAddress: p?.homeAddress ?? "", emergencyContactName:
    p?.emergencyContactName ?? "", emergencyContactPhone:
    p?.emergencyContactPhone ?? "", bankName: p?.bankName ?? "",
  accountHolderName: p?.accountHolderName ?? "", iban: "" };
}

/** The details with the IBAN reduced to its last four digits. */
function detailsOf(f: Form): PersonalDetails {
  return { legalName: f.legalName, preferredName: f.preferredName,
    dateOfBirth: f.dateOfBirth, mobile: f.mobile,
    personalEmail: f.personalEmail, homeAddress: f.homeAddress,
    emergencyContactName: f.emergencyContactName,
    emergencyContactPhone: f.emergencyContactPhone,
    bankName: f.bankName, accountHolderName: f.accountHolderName,
    ibanLast4: ibanLast4(f.iban) };
}

function PersonalForm({ id, personal }: { id: string;
  personal: PersonalDetails | null }) {
  const w = useW();
  const { data, state, dispatch } = useDemo();
  const [form, setForm] = useState<Form>(() => formOf(personal));
  const [err, setErr] = useState<string | null>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    let details: PersonalDetails;
    // The IBAN is read here; only its last four digits leave this form.
    try { details = detailsOf(form); } catch {
      setErr(w("ibanInvalid")); return;
    }
    try { checkPersonal(details); } catch {
      setErr(w("fillRequired")); return;
    }
    setErr(null);
    dispatch({ type: "pre-personal", id, details,
      on: data.people.asOf });
    setForm({ ...form, iban: "" });
  };
  return (
    <Card as="section" labelledBy="joiner-personal" pad="md" container>
      <SectionHeader level={2} id="joiner-personal" title={w("personal")} />
      <form onSubmit={submit} className={s.form}>
        {FIELDS.map(({ key, word }) => (
          <label key={key} className={s.field}>{w(word)}
            <input value={form[key]} className={s.hit}
              disabled={state.readOnly}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
          </label>
        ))}
        <div className={s.row}>
          <Button type="submit" variant="primary"
            disabled={state.readOnly}>{w("saveDetails")}</Button>
        </div>
      </form>
      {personal !== null && <p className={s.muted}>
        {w("ibanSaved", { last4: personal.ibanLast4 })}</p>}
      {err !== null && <p role="alert">{err}</p>}
    </Card>
  );
}

function SignForm({ id, view }: { id: string; view: JoinerView }) {
  const w = useW();
  const { data, state, dispatch } = useDemo();
  const [typed, setTyped] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const sign = (docId: string) => {
    if (view.personal === null) { setErr(w("signNeedsDetails")); return; }
    const same = typed.trim().toLowerCase()
      === view.personal.legalName.trim().toLowerCase();
    if (!same) { setErr(w("signMismatch")); return; }
    setErr(null);
    dispatch({ type: "pre-sign", id, docId, on: data.people.asOf });
  };
  return (
    <Card as="section" labelledBy="joiner-sign" pad="md" container>
      <SectionHeader level={2} id="joiner-sign" title={w("signTitle")} />
      <p className={s.muted}>{w("signLede")}</p>
      <label className={s.field}>{w("signTyped")}
        <input value={typed} className={s.hit}
          onChange={(e) => setTyped(e.target.value)} />
      </label>
      <ul className={s.list}>
        {view.signDocIds.map((docId) => {
          const done = view.signedDocIds.includes(docId);
          return (
            <li key={docId} className={s.doc}>
              <span>{docName(w, docId)}: <StatusChip
                tone={done ? "positive" : "attention"}>
                {w(done ? "signed" : "notSigned")}</StatusChip></span>
              {!done && (
                <Button disabled={state.readOnly}
                  onClick={() => sign(docId)}>
                  {w("signButton")}
                  <span className="visually-hidden">: {docName(w, docId)}</span>
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {err !== null && <p role="alert">{err}</p>}
    </Card>
  );
}
