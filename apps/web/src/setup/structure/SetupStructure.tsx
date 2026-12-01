import { hrefOf, navigate } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { ViewProps } from "../../views";
import { GeoSwitch } from "../geo/GeoSwitch";
import { ChecklistRecord, ChecklistsList } from "./Checklists";
import { Devices } from "./Devices";
import { Documents } from "./Documents";
import { Exclusions } from "./Exclusions";
import { Holidays } from "./Holidays";
import { Jobs } from "./Jobs";
import { Kpis } from "./Kpis";
import { SetupGrades } from "../../people/team/Grades";
import { LetterRecord, LettersList } from "./Letters";
import { SignOff } from "./SignOff";
import { Loading, NotFound } from "./ui";
import { useStructure } from "./useStructure";

/**
 * The Setup structure screens (WP11): jobs, documents, letters,
 * checklists, sign-off levels, KPIs, exemptions, devices, holidays.
 * Routes: `#/setup/structure/<page>/<id>/<tab>`.
 */
export function SetupStructure(p: ViewProps) {
  const d = useStructure();
  const { t: tr } = useLocale();
  const [, page = "", id, tab = ""] = p.rest;
  if (d === null) return <Loading />;
  const onTab = (t: string): void => navigate("setup", "structure", page,
    id ?? "", t);
  switch (page) {
    case "jobs": return <Jobs d={d} />;
    case "grades": return <SetupGrades />;
    case "documents": return <Documents d={d} />;
    case "letters":
      return id === undefined ? <LettersList d={d} />
        : <LetterRecord d={d} id={id} tab={tab} onTab={onTab} />;
    case "checklists":
      return id === undefined ? <ChecklistsList d={d} />
        : <ChecklistRecord d={d} id={id} />;
    case "sign-off": return <SignOff d={d} />;
    case "kpis": return <Kpis d={d} />;
    case "exemptions": return <Exclusions d={d} />;
    case "devices": return <><GeoSwitch /><Devices d={d} /></>;
    case "holidays": return <Holidays d={d} />;
    default: return <NotFound label={tr("swSetup.shSetup")}
      back={hrefOf("s", "setup")} />;
  }
}
