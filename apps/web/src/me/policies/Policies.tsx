import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { dayText } from "../../people/words";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import tpl from "../../ui/templates/templates.module.css";
import { Footnote } from "../../components/explain";
import { ackKey } from "../../demo/policies-state";
import { Answer } from "./Answer";
import { PolicyPage } from "./PolicyPage";
import p from "./policies.module.css";
import m from "../mine.module.css";

/** `#/me/policies[/<policy>[/<section>]]`: the library and the asking. */
export function Policies(props: { rest: string[] }) {
  const [id, section] = props.rest;
  return id === undefined ? <Library /> : (
    <PolicyPage id={id} section={section ?? null} />);
}

/** H15: ask about a policy, then the library below. */
function Library() {
  const { data, state } = useDemo();
  const { lang, t } = useLocale();
  const [text, setText] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const me = personFor(data, state.role);
  const lib = data.policies.library();
  const run = (e: React.FormEvent): void => {
    e.preventDefault();
    setAsked(text.trim() === "" ? null : text.trim());
  };
  return (
    <div className={tpl.page}>
      <PageHead title={t("swProMeDocs.polTitle")}
        lede={t("swProMeDocs.polLede")} />
      <div className={m.stack}>
        <form className={p.ask} onSubmit={run} role="search">
          <label className={m.field}>
            <span>{t("swProMeDocs.polYourQuestion")}</span>
            <input type="search" className={m.search} value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t("swProMeDocs.polExample")} />
          </label>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {t("swProMeDocs.polFind")}</button>
        </form>
        <p className={m.muted}>{data.policies.note}</p>
        {asked === null ? null : (
          <Answer question={asked} key={asked} />)}
        <Card as="section" labelledBy="lib" container pad="md">
          <SectionHeader level={2} id="lib"
            title={t("swProMeDocs.polAll")} />
          <ul className={p.list}>
            {lib.map((x) => {
              const ack = state.policyAcks[ackKey(me, x.id)];
              const done = ack?.version === x.version;
              return (
                <li key={x.id} className={p.row}>
                  <div>
                    <a href={hrefOf("me", "policies", x.id)}>{x.title}</a>
                    <p className={m.small}>
                      {t("swProMeDocs.polRow", { summary: x.summary,
                        version: x.version,
                        date: dayText(x.reviewed, lang) })}
                    </p>
                  </div>
                  <StatusChip tone={done ? "positive" : "attention"}>
                    {done ? t("swProMeDocs.polAcked")
                      : t("swProMeDocs.polNotAcked")}
                  </StatusChip>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
      <Footnote />
    </div>
  );
}
