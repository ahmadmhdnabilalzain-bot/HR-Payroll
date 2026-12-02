import { useState } from "react";
import { fils } from "@payroll/engine";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { reqViews } from "../reqs";
import { useRec } from "../useRec";
import s from "./AddCandidate.module.css";

/** Countries a candidate may come from: a pick, never typed. */
export const NATIONALITIES: readonly [string, MessageKey][] = [
  ["AE", "swRecruiting.natAE"], ["IN", "swRecruiting.natIN"],
  ["PK", "swRecruiting.natPK"], ["EG", "swRecruiting.natEG"],
  ["PH", "swRecruiting.natPH"], ["JO", "swRecruiting.natJO"],
  ["LB", "swRecruiting.natLB"], ["GB", "swRecruiting.natGB"],
  ["US", "swRecruiting.natUS"], ["NG", "swRecruiting.natNG"],
  ["SE", "swRecruiting.natSE"], ["CN", "swRecruiting.natCN"],
  ["OT", "swRecruiting.natOT"]];

const SOURCES = ["Job portal", "Agency", "Walk-in", "Internal",
  "Former staff"] as const;

/** The stored source value to its catalogue key. */
export const SOURCE_KEY: Record<string, MessageKey> = {
  Referral: "swRecruiting.srcReferral",
  "Talent pool": "swRecruiting.srcTalentPool",
  "Job portal": "swRecruiting.srcJobPortal",
  Agency: "swRecruiting.srcAgency", "Walk-in": "swRecruiting.srcWalkIn",
  Internal: "swRecruiting.srcInternal",
  "Former staff": "swRecruiting.srcFormerStaff" };

/**
 * Add a candidate: the name, the CV file by name, the contact, the
 * source and what they asked. The nationality is for the employer's
 * Emiratisation count only and is HR's alone to see. Sensitive
 * attributes beyond that are not asked for.
 */
export function AddCandidate(p: { reqKey?: string; onDone?: () => void }) {
  const rec = useRec();
  const { t } = useLocale();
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
    t("swRecruiting.addAdded", { name: name.trim() }));
    setName(""); setEmail(""); setPhone(""); setCv(""); setAsk("");
    setNote("");
    p.onDone?.();
  };
  return (
    <Card as="section" container pad="md" labelledBy="ac-h">
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        submit(); }} aria-labelledby="ac-h">
        <SectionHeader id="ac-h" level={3} title={t("swRecruiting.addTitle")} />
        <div className={s.grid2}>
          {p.reqKey === undefined && (
            <label className={s.field}>{t("swRecruiting.addPosition")}
              <select value={req} onChange={(e) => setReq(e.target.value)}>
                {reqs.map((r) => <option key={r.key} value={r.key}>
                  {r.title}, {r.departmentText}</option>)}
              </select></label>
          )}
          <label className={s.field}>{t("swRecruiting.addFullName")}
            <input value={name} onChange={(e) => setName(e.target.value)}
              autoComplete="off" /></label>
          <label className={s.field}>{t("swRecruiting.addEmail")}
            <input type="email" value={email} onChange={(e) =>
              setEmail(e.target.value)} autoComplete="off" /></label>
          <label className={s.field}>{t("swRecruiting.addPhone")}
            <input type="tel" value={phone} onChange={(e) =>
              setPhone(e.target.value)} autoComplete="off" /></label>
          <label className={s.field}>{t("swRecruiting.addSource")}
            <select value={source} onChange={(e) =>
              setSource(e.target.value)}>
              {SOURCES.map((x) => <option key={x} value={x}>{t(
                SOURCE_KEY[x]!)}</option>)}
            </select></label>
          <label className={s.field}>{t("swRecruiting.addCvFile")}
            <input value={cv} placeholder={t("swRecruiting.addCvPlaceholder")}
              onChange={(e) => setCv(e.target.value)} /></label>
          <label className={s.field}>{t("swRecruiting.addAsked")}
            <input inputMode="decimal" value={ask} onChange={(e) =>
              setAsk(e.target.value.replace(/[^\d.]/g, ""))} /></label>
          <label className={s.field}>{t("swRecruiting.addNationality")}
            <select value={nat} onChange={(e) => setNat(e.target.value)}>
              {NATIONALITIES.map(([c, n]) => <option key={c} value={c}>
                {t(n)}</option>)}
            </select></label>
        </div>
        <label className={s.field}>{t("swRecruiting.addNote")}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <p className={s.quiet}>{t("swRecruiting.addDemoNote")}</p>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!ok}>{t("swRecruiting.addSubmit")}</button>
        </div>
      </form>
    </Card>
  );
}
