import { useEffect, useRef } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { ackKey } from "../../demo/policies-state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import { NotFound } from "../../people/papers/Outside";
import { ROLE_WORD } from "../../people/papers/words";
import { dayText } from "../../people/words";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { OpenDocument } from "../../docs/OpenDocument";
import { PageHead } from "../../ui/templates";
import tpl from "../../ui/templates/templates.module.css";
import { Footnote } from "../../components/explain";
import { Note } from "./Answer";
import p from "./policies.module.css";
import m from "../mine.module.css";

const HOME = hrefOf("me", "policies");

/** One policy: its owner, version, sections and the acknowledgement. */
export function PolicyPage(props: { id: string; section: string | null }) {
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const toast = useToast();
  const cited = useRef<HTMLLIElement | null>(null);
  const pol = data.policies.byId(props.id);
  const me = personFor(data, state.role);
  useEffect(() => {
    cited.current?.scrollIntoView({ block: "start" });
  }, [props.section]);
  if (pol === null) {
    return <NotFound what="policy" back={t("swProMeDocs.polPolicies")}
      href={HOME} />;
  }
  const ack = state.policyAcks[ackKey(me, pol.id)];
  const current = ack?.version === pol.version ? ack : undefined;
  const name = (id: string): string =>
    data.people.person(id)?.name[lang] ?? id;
  const give = (): void => {
    dispatch({ type: "policy-ack", policyId: pol.id, ack: { by: me,
      role: state.role, on: data.policies.asOf, version: pol.version } });
    toast.show(t("swProMeDocs.polAckToast", { title: pol.title,
      version: pol.version }),
      () => dispatch({ type: "policy-unack", policyId: pol.id, by: me }));
  };
  return (
    <div className={tpl.page}>
      <PageHead title={pol.title} lede={pol.summary}
        back={{ label: t("swProMeDocs.polPolicies"), href: HOME }} />
      <div className={m.stack}>
        <Card informational pad="md">
          <dl className={p.meta}>
            <div><dt>{t("swProMeDocs.polOwner")}</dt><dd>{pol.owner}</dd></div>
            <div><dt>{t("swProMeDocs.polVersion")}</dt>
              <dd>{pol.version}</dd></div>
            <div><dt>{t("swProMeDocs.polLastReviewed")}</dt>
              <dd>{dayText(pol.reviewed, lang)}</dd></div>
          </dl>
        </Card>
        <Card container pad="md">
          <div className={m.stack}>
            <p><OpenDocument kind="policy" subject={pol.id}
              variant="button">{t("swProMeDocs.polOpenDoc")}</OpenDocument></p>
            <div className={m.actions}>
              {current !== undefined ? (
                <>
                  <span role="status" className={m.small}>
                    {t("swProMeDocs.polAckedBy", { name: name(current.by),
                      role: ROLE_WORD[current.role],
                      date: dayText(current.on, lang),
                      version: current.version })}
                  </span>
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => {
                      dispatch({ type: "policy-unack", policyId: pol.id,
                        by: me });
                      toast.show(t("swProMeDocs.polTakenBack"), give);
                    }}>{t("swProMeDocs.polTakeBack")}</button>
                </>
              ) : (
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={give}>{t("swProMeDocs.polAcknowledge")}</button>
              )}
            </div>
          </div>
        </Card>
        <ol className={p.sections}>
          {pol.sections.map((x) => (
            <li key={x.id} id={x.id} className={p.section}
              data-cited={x.id === props.section}
              ref={x.id === props.section ? cited : null}>
              <Card container pad="md">
                <div className={m.stack}>
                  <SectionHeader level={2}
                    title={`${x.number} ${x.heading}`} />
                  <p>{x.text}</p>
                  {x.note === null ? null : <Note text={x.note} />}
                </div>
              </Card>
            </li>
          ))}
        </ol>
      </div>
      <Footnote />
    </div>
  );
}
