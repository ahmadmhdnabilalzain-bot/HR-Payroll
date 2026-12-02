import { useRef, useState, type DragEvent } from "react";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { Card, IconChip, SectionHeader } from "../../ui/kit";
import { Receipt } from "../../ui/kit/icons";
import { maskMoney } from "../../ui/maskText";
import { amountsHidden } from "../../ui/mask";
import { hrefOf } from "../../demo/route";
import { SAMPLES } from "./samples";
import { useScanSay } from "./words-scan";
import { useLocale } from "../../i18n/LocaleProvider";
import a from "../assist.module.css";
import s from "./scan.module.css";

/** The biggest text file the scanner reads, in bytes. */
export const MAX_BYTES = 200 * 1024;

/**
 * Where the receipt text comes from: the text box (typed or pasted), a
 * sample, or a dropped or chosen text file. Photos and PDFs are refused
 * plainly: the scanner reads text only. While amounts are hidden the
 * text is masked and read-only (it holds amounts).
 */
export function ScanInput(p: { text: string; onText(t: string): void;
  onRead(t: string): void; onClear(): void; note: string;
  onNote(n: string): void }) {
  const say = useScanSay();
  const { lang } = useLocale();
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  const [over, setOver] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const take = async (file: File | undefined): Promise<void> => {
    if (file === undefined) return;
    const isText = file.type.startsWith("text/") || /\.txt$/i.test(file.name);
    if (!isText) return p.onNote(say("sc.notText", { name: file.name }));
    if (file.size > MAX_BYTES) return p.onNote(say("sc.tooBig",
      { kb: Math.round(file.size / 1024) }));
    const t = await file.text();
    p.onNote("");
    p.onText(t);
    p.onRead(t);
  };
  const drop = (e: DragEvent): void => {
    e.preventDefault();
    setOver(false);
    void take(e.dataTransfer.files[0]);
  };
  return (
    <Card as="section" labelledBy="scan-in" container pad="md">
      <div className={s.body}>
        <SectionHeader id="scan-in" title={(
          <span className={a.titleRow}>
            <IconChip icon={Receipt} size={28} />
            {say("sc.text")}
          </span>)} />
        <textarea id="scan-text" className={s.area} dir="auto"
          aria-label={say("sc.text")} placeholder={say("sc.placeholder")}
          value={hidden ? maskMoney(p.text) : p.text} readOnly={hidden}
          onChange={(e) => p.onText(e.target.value)} />
        {hidden && <p className={s.note} role="status">{say("sc.hidden")}</p>}
        <div className={s.drop} data-over={over}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)} onDrop={drop}>
          <span>{say("sc.drop")}</span>
          <input ref={pick} type="file" accept=".txt,text/plain" hidden
            aria-label={say("sc.choose")} onChange={(e) => {
              void take(e.target.files?.[0]);
              e.target.value = "";
            }} />
          <div className={a.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => pick.current?.click()}>{say("sc.choose")}
            </button>
          </div>
        </div>
        {p.note !== "" && <p className={s.note} role="status">{p.note}
          {" "}<a href={hrefOf("docread")}>{say("sc.readDoc")}</a></p>}
        <SectionHeader level={3} title={say("sc.samples")} />
        <ul className={a.chips}>
          {SAMPLES.map((x) => (
            <li key={x.id}>
              <button type="button" className={a.chip} onClick={() => {
                p.onNote("");
                p.onText(x.text);
                p.onRead(x.text);
              }}>{x.title[lang === "ar" ? 1 : 0]}</button>
            </li>))}
        </ul>
        <div className={a.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => p.onRead(p.text)}>
            {say("sc.read")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={p.onClear}>{say("sc.clear")}</button>
        </div>
      </div>
    </Card>
  );
}
