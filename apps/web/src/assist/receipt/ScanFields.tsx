import { useDemo } from "../../demo/state";
import { Card, StatusChip, type KitTone } from "../../ui/kit";
import { amountsHidden } from "../../ui/mask";
import type { Form } from "./form";
import type { Confidence, FieldName, Parsed } from "./types";
import { useScanSay, SCAN_WORDS, type ScanKey } from "./words-scan";
import s from "./scan.module.css";

const ORDER: readonly FieldName[] = ["merchant", "date", "total", "vat",
  "currency", "category"];

/** A mark is a status: found reads well, a guess is to check, a gap
 * is to fill in. The word is always shown beside the colour. */
const MARK: Record<Confidence, KitTone> = { found: "positive",
  guessed: "info", missing: "attention" };

const basisKey = (code: string): ScanKey => `b.${code}` in SCAN_WORDS
  ? `b.${code}` as ScanKey : "b.none";

/**
 * The draft as editable fields, each with its mark (found, guessed or
 * missing) and one line saying why. Amount fields mask their characters
 * while amounts are hidden. A field the person changed says so.
 */
export function ScanFields(p: { read: Parsed; from: Form; form: Form;
  kinds: readonly string[]; onChange(k: FieldName, v: string): void }) {
  const say = useScanSay();
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  return (
    <ul className={s.fields}>
      {ORDER.map((k) => {
        const f = p.read[k];
        const changed = p.form[k] !== p.from[k];
        const money = k === "total" || k === "vat";
        const id = `scan-${k}`;
        return (
          <Card as="li" key={k} variant="flat" pad="sm" container>
            <div className={s.field}>
              <div className={s.row}>
                <label className={s.label} htmlFor={id}>
                  {say(`f.${k}`)}</label>
                {k === "category" ? (
                  <select id={id} className={s.control} value={p.form[k]}
                    onChange={(e) => p.onChange(k, e.target.value)}>
                    <option value="">{say("f.choose")}</option>
                    {p.kinds.map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                ) : (
                  <input id={id} className={s.control} dir="auto"
                    type={money && hidden ? "password" : k === "date"
                      ? "date" : "text"} value={p.form[k]}
                    inputMode={money ? "decimal" : undefined}
                    autoComplete="off"
                    onChange={(e) => p.onChange(k, e.target.value)} />
                )}
                <span data-testid={`mark-${k}`}>
                  <StatusChip tone={MARK[f.confidence]}>
                    {say(`c.${f.confidence}`)}</StatusChip>
                </span>
                {changed && <StatusChip tone="accent">
                  {say("c.edited")}</StatusChip>}
              </div>
              <p className={s.basis}>{say(basisKey(f.basis),
                { what: f.what ?? "" })}</p>
            </div>
          </Card>
        );
      })}
    </ul>
  );
}
