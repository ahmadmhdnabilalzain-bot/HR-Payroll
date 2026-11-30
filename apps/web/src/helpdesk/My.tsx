import { Page } from "./bits";
import type { Desk } from "./useDesk";

/** STUB: replaced by the screen's own build. */
export function MyRequests(p: { desk: Desk }) {
  return <Page title={p.desk.say("core.title")}>
    <p>{p.desk.say("core.honest")}</p></Page>;
}

/** STUB: replaced by the screen's own build. */
export function MyForm(p: { desk: Desk }) {
  return <Page title={p.desk.say("core.title")}>
    <p>{p.desk.say("core.honest")}</p></Page>;
}

/** STUB: replaced by the screen's own build. */
export function MyPage(p: { desk: Desk; id: string }) {
  return <Page title={p.desk.say("core.title")}>
    <p>{p.desk.say("core.honest")}</p></Page>;
}
