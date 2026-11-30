import { hrefOf, useRoute } from "../demo/route";
import { useOptionalDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { ALL_AREAS } from "../nav/areas";
import b from "../ui/button.module.css";
import { isSchedulable } from "./model";
import { maySchedule } from "./rules";
import { say } from "./words";

/** The report a report page is, by its address (`#/reports/<id>`). */
export function areaOfRoute(rest: readonly string[]): string | null {
  const a = ALL_AREAS.find((x) => x.status === "live" &&
    typeof x.route !== "function" && x.route.section === "reports" &&
    x.route.rest?.[0] === rest[0] && rest[0] !== undefined);
  return a === undefined ? null : a.id;
}

/**
 * "Schedule this report", on a report's page head: a link to the form
 * with the report filled in. It shows only for a report that can be
 * scheduled and for a viewer who may schedule (HR, the General manager,
 * a manager who can open the report).
 */
export function ScheduleLink() {
  const route = useRoute();
  const demo = useOptionalDemo();
  const { lang } = useLocale();
  if (demo === null || route.section !== "reports") return null;
  const id = areaOfRoute(route.rest);
  const role = demo.state.role;
  const may = maySchedule({ role, readOnly: demo.state.readOnly });
  if (id === null || !isSchedulable(id) || !may) return null;
  return (
    <a className={`${b.btn} ${b.quiet}`}
      href={hrefOf("schedule", "new", `report:${id}`)}>
      {say(lang, "link.schedule")}</a>
  );
}

/** "Schedule" beside a saved view (Report templates, My views). */
export function ScheduleViewLink(p: { viewId: string }) {
  const demo = useOptionalDemo();
  const { lang } = useLocale();
  if (demo === null || !maySchedule({ role: demo.state.role,
    readOnly: demo.state.readOnly })) return null;
  return (
    <a className={`${b.btn} ${b.quiet}`}
      href={hrefOf("schedule", "new", `view:${p.viewId}`)}>
      {say(lang, "link.view")}</a>
  );
}
