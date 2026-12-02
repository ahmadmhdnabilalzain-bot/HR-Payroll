import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import { PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { FeatureRow } from "./FeatureRow";
import { FEATURE_IDS } from "./mirror";
import { pick, W } from "./words";
import s from "./switch.module.css";

/**
 * `#/feature-switches`: one switch per optional feature (projects, the
 * revenue forecast, the demo connectors, pre-boarding, the candidate
 * portal, benefits and perks) with its last change. HR and
 * the General manager flip them; anyone else who opens Setup only reads.
 * Off by default, so nothing of the three shows until a person turns it
 * on. The B8 features switch on their own Setup pages (`FeatureRow`).
 */
export function Switches() {
  const { state } = useDemo();
  const { lang } = useLocale();
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.lede, lang)} />
      {!may && (
        <Card informational pad="md">
          <p className={s.note}>{pick(W.readOnly, lang)}</p>
        </Card>
      )}
      <ul className={s.list} aria-label={pick(W.title, lang)}>
        {FEATURE_IDS.map((id) => <FeatureRow key={id} feature={id} />)}
      </ul>
    </div>
  );
}
