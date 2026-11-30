import { useDemo } from "../../demo/state";
import { amountsHidden } from "../../ui/mask";
import type { Form } from "./form";
import type { FieldName, Parsed } from "./types";
import { useScanSay, SCAN_WORDS, type ScanKey } from "./words-scan";
import s from "./scan.module.css";

const ORDER: readonly FieldName[] = ["merchant", "date", "total", "vat",
  "currency", "category"];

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
          <li key={k} className={s.field}>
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
              <span className={s.badge} data-c={f.confidence}
                data-testid={`mark-${k}`}>{say(`c.${f.confidence}`)}</span>
              {changed && <span className={s.badge}>{say("c.edited")}</span>}
            </div>
            <p className={s.basis}>{say(basisKey(f.basis),
              { what: f.what ?? "" })}</p>
          </li>
        );
      })}
    </ul>
  );
}
