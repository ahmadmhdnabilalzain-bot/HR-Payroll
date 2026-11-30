import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import type { ViewProps } from "../kernel/ui";
import { PageFoot, PageHead } from "../ui/templates";
import { SuspensionCase } from "./CasePage";
import { SuspensionList } from "./List";
import { NewSuspension } from "./NewForm";
import { PersonSuspension } from "./Person";
import { SuspensionSettings } from "./Settings";
import { useS } from "./text";
import s from "./suspension.module.css";

/**
 * `#/suspension`: suspension as a lifecycle state.
 *
 *   #/suspension               HR's and the General manager's list
 *   #/suspension/new           HR opens one
 *   #/suspension/settings      the client's pay policy
 *   #/suspension/person/<id>   the history on a person's file
 *   #/suspension/<case id>     one suspension
 *
 * The IT role reaches none of it. A person who opens the bare route is
 * taken to their own status.
 */
export function SuspensionView(p: ViewProps) {
  const x = useS();
  const { data, state } = useDemo();
  const [page, id] = p.rest;
  if (state.role === "it") {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={x("title")} />
        <p className={s.note} role="status">{x("outside")}</p>
        <PageFoot />
      </section>
    );
  }
  const staff = state.role === "hr" || state.role === "gm";
  if (page === undefined) {
    return staff ? <SuspensionList /> : <PersonSuspension key="own"
      employeeId={personFor(data, state.role)} />;
  }
  if (page === "new") return <NewSuspension />;
  if (page === "settings") return <SuspensionSettings />;
  if (page === "person" && id !== undefined) {
    return <PersonSuspension key={id} employeeId={id} />;
  }
  return <SuspensionCase key={page} id={page} />;
}
