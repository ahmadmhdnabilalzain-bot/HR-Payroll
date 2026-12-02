import { useEffect } from "react";
import { navigate } from "../demo/route";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { StatusChip } from "../ui/kit";
import { PageHead } from "../ui/templates";
import { Consent, NeverCaptured } from "./Consent";
import { DemoAgent } from "./DemoAgent";
import { Evidence } from "./Evidence";
import { evidenceOf, OWN_ROLES, PEOPLE_ROLES } from "./model";
import { People, Person } from "./People";
import { Retention } from "./Retention";
import { useWfh } from "./useWfh";
import s from "./wfhagent.module.css";

/** `#/wfh-agent/me`: the person's own agent page. */
function Mine() {
  const { t, w, me, asOf, lang, data } = useWfh();
  return (
    <div className={s.page}>
      <PageHead title={t("wfh.myTitle")} lede={t("wfh.myLede")}
        badge={<StatusChip tone="info">{t("wfh.demoLabel")}</StatusChip>} />
      <NeverCaptured />
      <Consent />
      <DemoAgent />
      <Evidence rows={evidenceOf(w, me, asOf)}
        who={data.employee(me).name[lang]} detail />
      <Retention edit={false} />
    </div>
  );
}

/**
 * `#/wfh-agent/<page>`: `me` for everyone but the IT manager, `people`
 * and `person/<id>` for HR and the General manager. The bare section
 * goes to the page the role starts on.
 */
export function WfhAgentView(p: ViewProps) {
  const { state, data } = useWfh();
  const [page, id] = p.rest;
  const own = OWN_ROLES.includes(state.role);
  const hr = PEOPLE_ROLES.includes(state.role);
  useEffect(() => {
    if (page === undefined && own) {
      navigate("wfh-agent", hr ? "people" : "me");
    }
  }, [page, own, hr]);
  if (!own) return <Outside />;
  switch (page) {
    case undefined: return null;
    case "me": return <Mine />;
    case "people": return hr ? <People /> : <Outside />;
    case "person":
      return hr && id !== undefined &&
        data.employees().some((e) => e.id === id)
        ? <Person id={id} /> : <Outside />;
    default: return <Outside missing />;
  }
}
