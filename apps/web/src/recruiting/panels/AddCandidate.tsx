import { useState } from "react";
import { fils } from "@payroll/engine";
import b from "../../ui/button.module.css";
import { reqViews } from "../reqs";
import { useRec } from "../useRec";
import s from "../recruiting.module.css";

/** Countries a candidate may come from: a pick, never typed. */
export const NATIONALITIES: readonly [string, string][] = [
  ["AE", "United Arab Emirates"], ["IN", "India"], ["PK", "Pakistan"],
  ["EG", "Egypt"], ["PH", "Philippines"], ["JO", "Jordan"],
  ["LB", "Lebanon"], ["GB", "United Kingdom"], ["US", "United States"],
  ["NG", "Nigeria"], ["SE", "Sweden"], ["CN", "China"], ["OT", "Other"]];

const SOURCES = ["Job portal", "Agency", "Walk-in", "Internal",
  "Former staff"] as const;

/**
 * Add a candidate: the name, the CV file by name, the contact, the
 * source and what they asked. The nationality is for the employer's
 * Emiratisation count only and is HR's alone to see. Sensitive
 * attributes beyond that are not asked for.
 */
export function AddCandidate(p: { reqKey?: string; onDone?: () => void }) {
  const rec = useRec();
  const { data, state } = rec;
  const reqs = reqViews(data, state).filter((r) => r.status === "open");
  const [req, setReq] = useState(p.reqKey ?? reqs[0]?.key ?? "");
  const [name, setName] = useState("");
  const [nat, setNat] = useState("AE");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [source, setSource] = useState<string>(SOURCES[0]);
  const [cv, setCv] = useState("");
  const [ask, setAsk] = useState("");
  const [note, setNote] = useState("");
  const ok = name.trim().length > 1 && req !== "" && Number(ask) > 0;
  const submit = (): void => {
    if (!ok) return;
    rec.run({ kind: "cand-add", reqKey: req, name: name.trim(),
      nationality: nat, email: email.trim(), phone: phone.trim(), source,
      cvFile: cv.trim(), expectation: fils(BigInt(Math.round(
        Number(ask) * 100))), note: note.trim(), referrerId: null },
    `${name.trim()} added to the pipeline.`);
    setName(""); setEmail(""); setPhone(""); setCv(""); setAsk("");
    setNote("");
    p.onDone?.();
  };
  return (
    <form className={s.group} onSubmit={(e) => { e.preventDefault();
      submit(); }} aria-labelledby="ac-h">
      <h3 id="ac-h" className={s.h3}>Add a candidate</h3>
      <div className={s.grid2}>
        {p.reqKey === undefined && (
          <label className={s.field}>Position
            <select value={req} onChange={(e) => setReq(e.target.value)}>
              {reqs.map((r) => <option key={r.key} value={r.key}>
                {r.title}, {r.departmentText}</option>)}
            </select></label>
        )}
        <label className={s.field}>Full name
          <input value={name} onChange={(e) => setName(e.target.value)}
            autoComplete="off" /></label>
        <label className={s.field}>Email
          <input type="email" value={email} onChange={(e) =>
            setEmail(e.target.value)} autoComplete="off" /></label>
        <label className={s.field}>Phone
          <input type="tel" value={phone} onChange={(e) =>
            setPhone(e.target.value)} autoComplete="off" /></label>
        <label className={s.field}>Source
          <select value={source} onChange={(e) =>
            setSource(e.target.value)}>
            {SOURCES.map((x) => <option key={x}>{x}</option>)}
          </select></label>
        <label className={s.field}>CV file name
          <input value={cv} placeholder="CV Name.pdf"
            onChange={(e) => setCv(e.target.value)} /></label>
        <label className={s.field}>Monthly basic they asked, AED
          <input inputMode="decimal" value={ask} onChange={(e) =>
            setAsk(e.target.value.replace(/[^\d.]/g, ""))} /></label>
        <label className={s.field}>Nationality (for the Emiratisation
          count; HR only)
          <select value={nat} onChange={(e) => setNat(e.target.value)}>
            {NATIONALITIES.map(([c, n]) => <option key={c} value={c}>
              {n}</option>)}
          </select></label>
      </div>
      <label className={s.field}>Note
        <textarea value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <p className={s.quiet}>The CV is kept as a file name only in this
        demo. Age, sex, religion, marital status and photo are not asked
        for.</p>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={!ok}>Add the candidate</button>
      </div>
    </form>
  );
}
