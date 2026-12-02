import { Card } from "../ui/kit";
import { deskHref, Page, Tabs } from "./bits";
import { SetupCanned } from "./SetupCanned";
import { SetupHours } from "./SetupHours";
import { SetupPolicies } from "./SetupPolicies";
import { SetupQueues } from "./SetupQueues";
import type { Desk } from "./useDesk";
import s from "./helpdesk.module.css";
import c from "./setup.module.css";

const SECTIONS: [string, "set.q" | "set.p" | "set.h" | "set.c"][] = [
  ["queues", "set.q"], ["policies", "set.p"], ["hours", "set.h"],
  ["canned", "set.c"]];

/** Setup for managers: queues, SLA policies, hours, canned replies. */
export function SetupPage(p: { desk: Desk }) {
  const { desk } = p;
  const { say } = desk;
  if (!desk.canManage) {
    return <Page title={say("core.na.title")}>
      <p className={s.muted}>{say("core.na.body")}</p></Page>;
  }
  const go = (id: string): void => {
    document.getElementById(id)?.scrollIntoView?.();
  };
  return (
    <Page title={say("set.title")}>
      <Tabs at="setup" />
      <Card variant="flat" pad="sm" informational>
        <p className={s.muted}>{say("core.honest")}</p>
      </Card>
      <nav aria-label={say("set.toc")}>
        <ul className={c.toc}>
          {SECTIONS.map(([id, k]) => <li key={id}>
            <a href={deskHref("setup")}
              onClick={(e) => { e.preventDefault(); go(id); }}>
              {say(k)}</a></li>)}
        </ul>
      </nav>
      <SetupQueues desk={desk} />
      <SetupPolicies desk={desk} />
      <SetupHours desk={desk} />
      <SetupCanned desk={desk} />
    </Page>
  );
}
