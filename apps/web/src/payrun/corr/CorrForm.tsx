import { fils } from "@payroll/engine";
import { useState } from "react";
import { hrefOf, navigate } from "../../demo/route";
import { filsOfInput } from "../../pay/derive";
import { Card, SectionHeader } from "../../ui/kit";
import { Money } from "../../ui/Money";
import { PageHead } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import b from "../../ui/button.module.css";
import { NoRecall } from "./NoRecall";
import {
  DIRS,
  KINDS,
  whyNotCreate,
  type CorrDir,
  type CorrKind,
  type LineInput,
  type Why,
} from "./model";
import { useCorr } from "./useCorr";
import f from "../flow/flow.module.css";
import c2 from "./Corr.module.css";
import s from "../PayRun.module.css";

/** `#/pay-run/run-corrections/new`: prepare a correction to the run. */
export function CorrForm() {
  const c = useCorr();
  const { say, who, v, known, fileOut, signedOff, state } = c;
  const toast = useToast();
  const [lines, setLines] = useState<LineInput[]>([]);
  const [person, setPerson] = useState("");
  const [kind, setKind] = useState<CorrKind>("overtime");
  const [dir, setDir] = useState<CorrDir>("owed-to-person");
  const [amount, setAmount] = useState("");
  const [onFile, setOnFile] = useState(false);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<Why | null>(null);
  const add = (): void => {
    const f = filsOfInput(amount);
    if (person === "") return setProblem(say("form.badPerson"));
    if (f === null || f <= 0n) return setProblem(say("form.badAmount"));
    setLines([...lines, { employee: person, kind, dir, fils: Number(f),
      onFile, note }]);
    setAmount("");
    setNote("");
    setProblem(null);
  };
  const prepare = (): void => {
    if (lines.length === 0) return setProblem(say("form.needLine"));
    if (reason.trim().length < 3) return setProblem(say("form.badReason"));
    const why = whyNotCreate({ seat: v.seat, signedOff, fileOut, known,
      lines, reason });
    const action = { type: "pc-create" as const, run: v.run,
      chain: v.chain, by: v.me, on: c.stamp(), reason, lines, signedOff,
      fileOut, known };
    if (why === "CORRECTION_FILE_ISSUED") {
      c.act(action);
      setRefused(why);
      return;
    }
    if (why !== null) return setRefused(why);
    c.act(action);
    toast.show(say("toast.prepared"));
    navigate("pay-run", "run-corrections", `pcorr-${state.payCorr.next}`);
  };
  return (
    <section aria-labelledby="corr-form-title" className={s.step}>
      <PageHead id="corr-form-title" title={say("form.title")}
        lede={say("form.lede")}
        crumbs={[{ label: say("title"),
          href: hrefOf("pay-run", "run-corrections") }]} />
      <NoRecall />
      <Card variant="flat" className={f.card}>
        <label className={s.field}>{say("form.person")}
          <select value={person} onChange={(e) => setPerson(e.target.value)}>
            <option value="">{say("form.choose")}</option>
            {c.data.employees().map((e) => (
              <option key={e.id} value={e.id}>{who(e.id)}</option>))}
          </select>
        </label>
        <label className={s.field}>{say("form.kind")}
          <select value={kind}
            onChange={(e) => setKind(e.target.value as CorrKind)}>
            {KINDS.map((k) => (
              <option key={k} value={k}>{say(`kind.${k}`)}</option>))}
          </select>
        </label>
        <label className={s.field}>{say("form.amount")}
          <input inputMode="decimal" value={amount} maxLength={14}
            onChange={(e) => setAmount(e.target.value)} />
        </label>
        <fieldset className={c2.choices}>
          <legend>{say("form.dir")}</legend>
          {DIRS.map((d) => (
            <label key={d} className={c2.choice}>
              <input type="radio" name="corr-dir" checked={dir === d}
                onChange={() => setDir(d)} />{say(`dir.${d}`)}
            </label>))}
        </fieldset>
        <label className={c2.choice}>
          <input type="checkbox" checked={onFile}
            onChange={(e) => setOnFile(e.target.checked)} />
          {say("form.onFile")}
        </label>
        <p className={s.blockSub}>{say("form.onFileHelp")}</p>
        <label className={s.field}>{say("form.note")}
          <input value={note} maxLength={200}
            onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={add}>{say("form.add")}</button>
      </Card>
      <Card variant="flat" className={f.card}>
      <SectionHeader title={say("form.lines")} />
      {lines.length === 0 ? <p className={s.stepSub}>{say("form.noLines")}</p>
        : (
          <ul className={c2.lines}>
            {lines.map((l, i) => (
              <li key={`${l.employee}-${i}`} className={c2.line}>
                {who(l.employee)}, {say(`kind.${l.kind}`)},{" "}
                {say(`dir.${l.dir}`)}:{" "}
                <Money value={fils(BigInt(l.fils))} size="sm" />
                {l.onFile && <span>{" "}({say("fx.salary-file")})</span>}
                {" "}
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  aria-label={`${say("form.remove")}: ${who(l.employee)}`}
                  onClick={() => setLines(lines.filter((_, j) => j !== i))}>
                  {say("form.remove")}</button>
              </li>))}
          </ul>
        )}
      </Card>
      <Card variant="flat" className={f.card}>
      <label className={s.field}>{say("form.reason")}
        <textarea value={reason} maxLength={500}
          onChange={(e) => setReason(e.target.value)} />
      </label>
      {problem !== null && (
        <p className={s.why} role="alert" data-testid="corr-problem">
          {problem}</p>)}
      {refused !== null && (
        <p className={s.why} role="alert" data-testid="corr-refused">
          <strong>{say("refused")}</strong>{" "}{c.refusal(refused)}</p>)}
      <div className={s.approveActions}>
        <button type="button" className={`${b.btn} ${b.primary} ${b.large}`}
          onClick={prepare}>{say("form.prepare")}</button>
        <a className={`${b.btn} ${b.quiet} ${b.large}`}
          href={hrefOf("pay-run", "run-corrections")}>
          {say("form.cancel")}</a>
      </div>
      </Card>
    </section>
  );
}
