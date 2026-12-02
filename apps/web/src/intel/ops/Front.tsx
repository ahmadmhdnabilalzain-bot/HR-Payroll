import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { mayOpenPage } from "./access";
import { enabled, OPS_MODULES, type OpsModuleId } from "./ops-modules";
import { Page, useOps } from "./ui";
import s from "./ops.module.css";
import { Card, SectionHeader } from "../../ui/kit";

const JOB: Record<OpsModuleId, { page: string; line: MessageKey }> = {
  "bus-factor": { page: "bus-factor",
    line: "swIntelOps.frontJobBusFactor" },
  skills: { page: "skills",
    line: "swIntelOps.frontJobSkills" },
  ramp: { page: "ramp",
    line: "swIntelOps.frontJobRamp" },
  "one-on-one": { page: "one-on-one",
    line: "swIntelOps.frontJobOneOnOne" },
  "role-creep": { page: "role-creep",
    line: "swIntelOps.frontJobCreep" },
  contractors: { page: "contractors",
    line: "swIntelOps.frontJobContractors" },
  clash: { page: "clash",
    line: "swIntelOps.frontJobClash" },
  housing: { page: "housing",
    line: "swIntelOps.frontJobHousing" },
  ppe: { page: "ppe",
    line: "swIntelOps.frontJobPpe" },
  "roll-call": { page: "roll-call",
    line: "swIntelOps.frontJobRollCall" },
};

/** `#/intel`: the modules the company has on, for this person. */
export function Front() {
  const c = useOps();
  const { t } = useLocale();
  const mine = OPS_MODULES.filter((m) => enabled(c.set, m.id) &&
    mayOpenPage(JOB[m.id].page, c.viewer));
  return (
    <Page id="intel-front" title={t("swIntelOps.insightTitle")}
      lede={t("swIntelOps.frontLede")}
      back={{ label: t("swIntelOps.homeLabel"), href: hrefOf("home") }}>
      <ul className={s.list}>
        {mine.map((m) => (
          <Card as="li" variant="flat" pad="md" container key={m.id}>
            <SectionHeader level={3} title={
              <a href={hrefOf("intel", JOB[m.id].page)}>{m.title}</a>} />
            <p className={s.meta}>{t(JOB[m.id].line)}</p>
          </Card>))}
        {mine.length === 0 && (
          <li className={s.muted}>{t("swIntelOps.frontNone")}</li>)}
      </ul>
    </Page>
  );
}
