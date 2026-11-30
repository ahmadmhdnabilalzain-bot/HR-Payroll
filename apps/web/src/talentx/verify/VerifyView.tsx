import type { ViewProps } from "../../kernel/ui";
import { useVerify } from "./view";
import { CasePage } from "./CasePage";
import { Cases } from "./Cases";
import { VerifySettings } from "./Settings";
import { TalentGate } from "../switch/Gate";
import s from "./verify.module.css";

function Body({ rest }: { rest: string[] }) {
  const v = useVerify();
  const [page, id] = rest;
  if (!v.rights.read && !v.rights.chip) {
    return <p className={s.muted}>{v.say("na")}</p>;
  }
  switch (page) {
    case "case": return v.rights.read ? <CasePage key={id}
      id={id ?? ""} /> : <p className={s.muted}>{v.say("na")}</p>;
    case "settings": return <VerifySettings />;
    default: return <Cases />;
  }
}

/**
 * `#/talent-verify` (cases), `/case/<id>`, `/settings`. Every page
 * checks the role itself; while the switch is off the gate shows the
 * standard page.
 */
export function VerifyView(p: ViewProps) {
  return (
    <TalentGate id="verify" title="Background checks">
      <Body rest={p.rest} />
    </TalentGate>
  );
}
