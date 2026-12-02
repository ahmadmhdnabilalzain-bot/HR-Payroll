import { useState } from "react";
import { navigate } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import tp from "../../ui/templates/templates.module.css";
import { examples, interpret } from "./interpret";
import { useAskContext } from "./useAsk";
import s from "./Ask.module.css";

/**
 * X34: type what you want to see; the words are matched to a report by
 * rules (no model) and that report opens with its filter set. When
 * nothing matches, the list of reports below stays the way in.
 */
export function AskBox(p: { autoFocus?: boolean;
  /** The page's own title already says "Ask for a report". */
  titled?: boolean }) {
  const ctx = useAskContext();
  const { t } = useLocale();
  const toast = useToast();
  const [text, setText] = useState("");
  const [miss, setMiss] = useState(false);
  const go = (q: string): void => {
    const a = interpret(q, ctx);
    if (a.kind === "none") {
      setMiss(true);
      return;
    }
    setMiss(false);
    const head = a.filterText === ""
      ? t("swReports.askOpened", { name: a.target.label })
      : t("swReports.askOpenedWith", { name: a.target.label,
        filter: a.filterText });
    toast.show(a.note === "" ? head : `${head} ${a.note}`);
    navigate("reports", ...a.rest);
  };
  return (
    <Card as="section" pad="md" labelledBy="ask-report-title"
      className={s.box}>
      <SectionHeader level={2} id="ask-report-title"
        title={t("swReports.askTitle")}
        className={p.titled === true ? "visually-hidden" : undefined} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        go(text);
      }}>
        <div className={[tp.field, s.fieldWrap].join(" ")}>
          <input id="ask-report-input" type="text"
            value={text} autoFocus={p.autoFocus === true}
            autoComplete="off" enterKeyHint="go"
            aria-label={t("swReports.askSay")}
            aria-describedby="ask-report-note"
            placeholder={t("swReports.askPlaceholder")}
            onChange={(e) => {
              setText(e.target.value);
              setMiss(false);
            }} />
        </div>
        <button type="submit" className={[b.btn, b.secondary].join(" ")}>
          {t("swReports.askShow")}
        </button>
      </form>
      <p id="ask-report-note" className={s.note}>
        {t("swReports.askNote")}
      </p>
      {miss && (
        <p className={s.miss} role="status">
          {t("swReports.askMiss")}
        </p>
      )}
      <ul className={s.examples} aria-label={t("swReports.askExamples")}>
        {examples(ctx).map((q) => (
          <li key={q}>
            <button type="button" className={s.example} onClick={() => {
              setText(q);
              go(q);
            }}>{q}</button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
