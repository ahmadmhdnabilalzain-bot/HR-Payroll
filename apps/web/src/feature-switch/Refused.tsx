import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import { PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import s from "./switch.module.css";
import { pick, W } from "./words";

/**
 * What a seat sees on `#/feature-switches` (and its sub-paths) when the
 * route guard refuses it: the module's own sentence, in place of the
 * shell's shared page. Only HR and the General manager open the page;
 * the guard (nav/registry.ts) does the refusing, this only says so.
 */
export function SwitchesRefused() {
  const { lang } = useLocale();
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} />
      <Card informational pad="md">
        <p className={s.note}>{pick(W.outside, lang)}</p>
      </Card>
    </div>
  );
}
