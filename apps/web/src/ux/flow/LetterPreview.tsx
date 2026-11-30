import { useEffect, useState, type ReactNode } from "react";
import type { LetterDoc } from "../../asks/parts";
import { LetterView } from "../../asks/parts";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { Lang } from "../../i18n/types";
import { DownloadPdf, type PdfDoc } from "../../pdf";
import { letterDocPdf } from "../../pdf/letter";
import { buttonClass } from "../../ui/Button";
import { useWords } from "./words";
import s from "./flow.module.css";

/** What decides whether the reader has to read again: the letter's own
 * fields. Any change clears the tick. */
export const previewKey = (d: LetterDoc, lang: Lang): string =>
  JSON.stringify([d.name, d.body, d.addressee, d.choices, d.employeeId,
    d.chain.map((c) => c.order), lang]);

/**
 * The paper preview of a generated letter, drawn from the same fields
 * as the form, so it updates as they change (Arabic is mirrored, right
 * to left, with the Arabic file behind Download). Send and Download
 * appear only after the reader ticks that they have read the letter as
 * it will be sent; changing any field clears the tick, so what is sent
 * is always what was previewed.
 */
export function LetterPreview(p: { doc: LetterDoc; onSend?: () => void;
  sendLabel?: string; canSend?: boolean; extra?: ReactNode }) {
  const app = useLocale().lang;
  const say = useWords();
  const { data, state } = useDemo();
  const [lang, setLang] = useState<Lang>(app);
  const [read, setRead] = useState(false);
  const key = previewKey(p.doc, lang);
  useEffect(() => setRead(false), [key]);
  const make = (): PdfDoc => letterDocPdf(data, state.role, p.doc,
    { lang });
  return (
    <section className={s["preview"]} aria-label={say("prev.title")}
      data-testid="letter-preview">
      <div className={s["bar"]}>
        <span className={s["langs"]} role="group"
          aria-label={say("prev.lang")}>
          {(["en", "ar"] as const).map((l) => (
            <button key={l} type="button" className={s["lang"]}
              aria-pressed={lang === l} lang={l}
              onClick={() => setLang(l)}>{say(`prev.${l}`)}</button>
          ))}
        </span>
        <span className={s["muted"]}>{say("prev.live")}</span>
      </div>
      <div className={s["previewScroll"]} dir={lang === "ar" ? "rtl" : "ltr"}
        lang={lang} data-preview-dir={lang === "ar" ? "rtl" : "ltr"}>
        <LetterView doc={p.doc} />
      </div>
      <label className={s["tick"]}>
        <input type="checkbox" checked={read}
          onChange={(e) => setRead(e.target.checked)} />
        {say("prev.read")}
      </label>
      {!read && <p className={s["muted"]}>{say("prev.first")}</p>}
      {read && (
        <div className={s["bar"]}>
          {p.onSend !== undefined && (
            <button type="button" className={buttonClass("primary")}
              disabled={p.canSend === false} onClick={p.onSend}>
              {p.sendLabel ?? say("prev.send")}
            </button>
          )}
          <DownloadPdf menu={false} label={say("prev.download")}
            doc={make} />
        </div>
      )}
      {p.extra}
    </section>
  );
}
