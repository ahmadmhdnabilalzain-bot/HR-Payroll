import { useRunApproval } from "../demo/actions";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { PageHeader } from "../ui/templates/PageHeader";
import { payStage } from "./payStage";
import { priorityLists } from "./priorities";
import { homeMode } from "./today/mode";
import { Priorities } from "./today/Priorities";
import b from "./today/List.module.css";

/**
 * Home's "All N priorities" (`#/home/priorities`): the whole list, not
 * the top four. Two groups, each counted by its own rows: the decisions
 * waiting for this viewer first, then every Home priority (N of them),
 * each with its type, what it concerns, how urgent it is and the list
 * where it is handled. Same rows and counts as Home (priorities.ts).
 */
export function PrioritiesPage() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const run = useRunApproval();
  const mode = homeMode(data.payCalendar(),
    run.phase === "file" ? payStage(state) : null);
  const lists = priorityLists(data, state, mode, t, lang);
  return (
    <div>
      <PageHeader crumbs={[{ label: t("home.crumbHome"),
        href: "#/home" }]} title={t("home.prioTitle")} />
      <div className={b.board}>
        <div className={b.cols}>
          <Priorities id="prio-dec-title" title={t("home.decTitle")}
            count={lists.decisions.length} rows={lists.decisions}
            empty={t("home.decNone")} showAll />
          <Priorities id="prio-all-title" title={t("home.prioAll")}
            count={lists.items.length} rows={lists.items}
            empty={t("home.prioNone")} showAll />
        </div>
      </div>
    </div>
  );
}
