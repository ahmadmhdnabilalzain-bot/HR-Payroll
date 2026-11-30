import { useDemo } from "../demo/state";
import { PageFoot, PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import { Mine } from "./Mine";
import { Missing } from "./Missing";
import { RulesPage } from "./RulesPage";
import { Team } from "./Team";
import { viewOf } from "./model";
import { useSay } from "./words";
import s from "./docgaps.module.css";

/**
 * `#/docgaps`: missing mandatory documents.
 *   #/docgaps         HR and the General manager: the list; a manager:
 *                     team counts; a person: their own list
 *   #/docgaps/rules   the company's rules (HR edits, others read)
 *   #/docgaps/mine    my own list
 * The IT role reaches none of them.
 */
export function DocGapsView(p: ViewProps) {
  const say = useSay();
  const { state } = useDemo();
  const v = viewOf(state);
  const [page] = p.rest;
  if (v === "none") {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={say("title")} />
        <p className={s.note} role="status">{say("outside")}</p>
        <PageFoot />
      </section>
    );
  }
  if (page === "mine") return <Mine />;
  if (page === "rules") {
    return v === "all" ? <RulesPage /> : (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={say("title")} />
        <p className={s.note} role="status">{say("outside")}</p>
        <PageFoot />
      </section>);
  }
  if (v === "all") return <Missing />;
  return v === "team" ? <Team /> : <Mine />;
}
