import { useMemo, useState } from "react";
import { CrmTemplate, type CrmStage, type CrmTemplateEdits }
  from "../api/contract";
import { Btn, Multi, Pick, Problems, Text } from "./setup-bits";
import { issueLines, slugFor, wholeOf } from "./setup-util";
import type { Crm } from "./useCrm";
import s from "./crm-setup.module.css";

interface Row {
  k: number; id: string; en: string; ar: string; prob: string;
  kind: CrmStage["kind"]; att: string[]; fields: string[];
}

const toRow = (st: CrmStage, k: number): Row => ({ k, id: st.id,
  en: st.label.en, ar: st.label.ar, prob: String(st.probability),
  kind: st.kind, att: st.requiredAttachments, fields: st.requiredFields });

/** The stages as the schema reads them; a new row gets its id here. */
export function stagesOf(rows: Row[]): CrmStage[] {
  const taken = new Set(rows.map((r) => r.id).filter((x) => x !== ""));
  return rows.map((r) => {
    const id = r.id !== "" ? r.id : slugFor(r.en, taken);
    taken.add(id);
    return { id, label: { en: r.en, ar: r.ar },
      probability: wholeOf(r.prob), kind: r.kind,
      requiredAttachments: r.att, requiredFields: r.fields };
  });
}

/** The Stages editor: label, probability, kind, checklists, order. */
export function StagesEditor(p: { crm: Crm; edits: CrmTemplateEdits | null;
  save: (e: CrmTemplateEdits) => void }) {
  const { crm } = p;
  const { say, tpl } = crm;
  const [rows, setRows] = useState<Row[]>(
    () => tpl.stages.map(toRow));
  const [next, setNext] = useState(tpl.stages.length);
  const [note, setNote] = useState("");
  const built = useMemo(() => stagesOf(rows), [rows]);
  const lines = useMemo(() => {
    const r = CrmTemplate.safeParse({ ...tpl, stages: built });
    return r.success ? [] : issueLines(r.error, say);
  }, [built, tpl, say]);
  const edit = (k: number, patch: Partial<Row>): void => {
    setNote("");
    setRows(rows.map((r) => (r.k === k ? { ...r, ...patch } : r)));
  };
  const move = (i: number, by: -1 | 1): void => {
    const j = i + by;
    if (j < 0 || j >= rows.length) return;
    const c = [...rows];
    [c[i], c[j]] = [c[j]!, c[i]!];
    setRows(c);
  };
  const remove = (k: number): void => {
    if (rows.length <= 3) { setNote(say("set.min3")); return; }
    setNote("");
    setRows(rows.filter((r) => r.k !== k));
  };
  const add = (): void => {
    setNote("");
    const open = rows.findIndex((r) => r.kind !== "open");
    const row: Row = { k: next, id: "", en: say("set.newStage"),
      ar: say("set.newStage"), prob: "10", kind: "open", att: [],
      fields: [] };
    setNext(next + 1);
    const at = open === -1 ? rows.length : open;
    setRows([...rows.slice(0, at), row, ...rows.slice(at)]);
  };
  const attPicks = tpl.attachmentKinds.map(
    (a): [string, string] => [a.id, crm.label(a.label)]);
  const fieldPicks = tpl.fields.map(
    (f): [string, string] => [f.key, crm.label(f.label)]);
  const kinds: [string, string][] = [["open", say("set.kind.open")],
    ["won", say("set.kind.won")], ["lost", say("set.kind.lost")]];
  return (
    <section className={s.panel} aria-labelledby="set-stages">
      <h2 className={s.h2} id="set-stages">{say("set.stages")}</h2>
      <p className={s.muted}>{say("set.stagesHelp")}</p>
      {rows.map((r, i) => (
        <div key={r.k} className={s.item} role="group"
          aria-label={say("set.st.row", { n: i + 1 })}>
          <h3 className={s.h3}>{say("set.st.row", { n: i + 1 })}</h3>
          <div className={s.grid}>
            <Text label={`${say("set.st.en")} (${i + 1})`} value={r.en}
              onChange={(v) => edit(r.k, { en: v })} />
            <Text label={`${say("set.st.ar")} (${i + 1})`} value={r.ar}
              dir="rtl" onChange={(v) => edit(r.k, { ar: v })} />
            <Text label={`${say("set.st.prob")} (${i + 1})`} value={r.prob}
              inputMode="numeric" dir="ltr"
              onChange={(v) => edit(r.k, { prob: v })} />
            <Pick label={`${say("set.st.kind")} (${i + 1})`} value={r.kind}
              options={kinds} onChange={(v) => edit(r.k,
                { kind: v as Row["kind"] })} />
          </div>
          <Multi legend={say("set.st.att")} picks={attPicks} chosen={r.att}
            empty={say("set.none")} onChange={(v) => edit(r.k, { att: v })} />
          <Multi legend={say("set.st.fields")} picks={fieldPicks}
            chosen={r.fields} empty={say("set.none")}
            onChange={(v) => edit(r.k, { fields: v })} />
          <div className={s.row}>
            <Btn onClick={() => move(i, -1)} disabled={i === 0}
              aria={`${say("set.up")} (${i + 1})`}>{say("set.up")}</Btn>
            <Btn onClick={() => move(i, 1)} disabled={i === rows.length - 1}
              aria={`${say("set.down")} (${i + 1})`}>{say("set.down")}</Btn>
            <Btn onClick={() => remove(r.k)}
              aria={`${say("set.remove")} (${i + 1})`}>
              {say("set.remove")}</Btn>
          </div>
        </div>))}
      {note === "" ? null : <p className={s.ok} role="status">{note}</p>}
      <Problems title={say("set.problems")} lines={lines} />
      <div className={s.row}>
        <Btn onClick={add}>{say("set.addStage")}</Btn>
        <Btn primary disabled={lines.length > 0}
          onClick={() => p.save({ ...(p.edits ?? {}), stages: built })}>
          {say("set.save")}</Btn>
      </div>
    </section>
  );
}
