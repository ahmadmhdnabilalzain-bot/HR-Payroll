import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { useAskHr, REQUESTS_HREF } from "./ask";
import p from "./policies.module.css";
import m from "../mine.module.css";

/** The answer to one question: the quoted text and where it is from. */
export function Answer(props: { question: string }) {
  const { data } = useDemo();
  const { t } = useLocale();
  const ask = useAskHr();
  const a = data.policies.ask(props.question);
  const [top, ...more] = a.hits;
  return (
    <section className={p.answer} aria-live="polite"
      aria-label={t("swProMeDocs.polAnswerAria")}>
      <Card container pad="md">
        <div className={m.stack}>
          {top === undefined ? (
            <>
              <SectionHeader level={2} title={data.policies.notCovered} />
              <p className={m.muted}>{t("swProMeDocs.polNotFound")}</p>
            </>
          ) : (
            <>
              <blockquote className={p.quote}>{top.quote}</blockquote>
              <a className={p.cite} href={hrefOf("me", "policies", top.policyId,
                top.sectionId)}>{top.citation}</a>
              {top.note === null ? null : <Note text={top.note} />}
              {more.length === 0 ? null : (
                <div className={m.stack}>
                  <p className={m.small}>{t("swProMeDocs.polAlsoSee")}</p>
                  <ul className={p.also}>
                    {more.map((h) => (
                      <li key={h.sectionId}>
                        <a className={p.cite} href={hrefOf("me", "policies",
                          h.policyId, h.sectionId)}>{h.citation}</a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
          <div className={m.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => ask(props.question)}>
              {t("swProMeDocs.polAskHr")}</button>
            <a className={p.cite} href={REQUESTS_HREF}>
              {t("swProMeDocs.meMyRequests")}</a>
          </div>
        </div>
      </Card>
    </section>
  );
}

/** A statutory point, worded "as we read it", behind a disclosure. */
export function Note(props: { text: string }) {
  const { t } = useLocale();
  return (
    <details className={p.note}>
      <summary>{t("swProMeDocs.polReadLaw")}</summary>
      <p>{props.text}</p>
    </details>
  );
}
