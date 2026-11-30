import { useDemo } from "../demo/state";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { Detail } from "./Detail";
import { Form } from "./Form";
import { List } from "./List";
import { Log } from "./Log";
import { maySchedule } from "./rules";

/**
 * `#/schedule/...`: the list, the run log, one schedule, the form. Only
 * HR, the General manager and managers have these pages (an employee, the
 * IT manager and the read-only board are outside the view, by link too);
 * what a manager sees inside is their own (derive.ts).
 */
export function ScheduleView(p: ViewProps) {
  const { state } = useDemo();
  const [page, id] = p.rest;
  if (!maySchedule(state)) return <Outside />;
  switch (page) {
    case "log": return <Log />;
    case "new": return <Form source={id} />;
    case "s": return id === undefined ? <List /> : <Detail id={id} />;
    default: return <List />;
  }
}
