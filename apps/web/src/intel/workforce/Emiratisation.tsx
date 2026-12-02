import { formatAed } from "@payroll/engine";
import { useMemo, useState } from "react";
import { ExplainLink } from "../../components/explain";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { isOffice } from "./access";
import { emiratiDoc } from "./docs";
import {
  bpsText,
  contribution,
  hiresToTarget,
  isNeeds,
  options,
  position,
  scenario,
  type Change,
} from "./emirati";
import { explainShare } from "./explain";
import { leaversOf } from "../../emirati/changes";
import { modelSections } from "../../emirati/doc";
import { Fig, RuleFlag } from "../../emirati/Fig";
import { buildModel } from "../../emirati/position";
import { RulePosition } from "../../emirati/RuleView";
import { useEmirati } from "../../emirati/useEmirati";
import { useWords } from "../../emirati/words";
import { Closed, Strip } from "./parts";
import { Nav } from "./Nav";
import { Proposals } from "./Proposals";
import { useIntel } from "./useIntel";
import s from "./intel.module.css";

/**
 * `#/intel/emiratisation`: the Emirati share against the tenant's
 * target, the gap in posts, and what one hire or one departure does.
 * It warns on any scenario that reduces headcount or reclassifies a
 * role, and never offers one as an option.
 */
export function Emiratisation() {
  const { state } = useDemo();
  const { t } = useLocale();
  const say = useWords();
  const { seed, asOf, settings, who, run, actor } = useIntel();
  const [hireN, setHireN] = useState(1);
  const [hireEm, setHireEm] = useState(true);
  const [leaver, setLeaver] = useState("");
  const [reclass, setReclass] = useState("");
  const changes: Change[] = useMemo(() => [
    ...(hireN > 0 ? [{ kind: "hire" as const, emirati: hireEm,
      skilled: true, count: hireN }] : []),
    ...(leaver === "" ? [] : [{ kind: "leave" as const, personId: leaver }]),
    ...(reclass === "" ? [] : [{ kind: "reclassify" as const,
      personId: reclass, skilled: false }])],
  [hireN, hireEm, leaver, reclass]);
  const now = useMemo(() => position(seed.people, settings),
    [seed.people, settings]);
  const scen = useMemo(() => scenario(seed.people, settings, changes),
    [seed.people, settings, changes]);
  const opts = useMemo(() => options(seed.people, settings, seed.grades,
    [3, 5, 7]), [seed.people, settings, seed.grades]);
  const emi = useEmirati();
  const leavers = leaversOf(state);
  const ruleDoc = useMemo(() => modelSections(buildModel({ say,
    lang: emi.lang, day: asOf, profile: settings.sectorProfile,
    regime: settings.regime, recs: emi.recs, company: emi.em.company,
    leaverIds: leavers }), say), [say, emi.lang, asOf, settings,
    emi.recs, emi.em.company, leavers.join(",")]);
  if (!state.intel.flags["intel.emiratisation"]) return <Closed off />;
  if (!isOffice(who)) return <Closed off={false} />;
  const word = settings.countingRule === "skilled-only"
    ? t("swIntelGov.emSkilledOnly") : t("swIntelGov.emAllStaff");
  const doc = () => emiratiDoc({ target: settings.targetBps === null
    ? t("swIntelGov.emNotEntered") : bpsText(settings.targetBps),
  source: settings.targetSource, rule: word,
  regime: settings.regime === "MOHRE_50" ? t("swIntelGov.emMohre")
    : t("swIntelGov.emCbuae"), sector: settings.regime === "CBUAE_SECTOR" },
  now, isNeeds(scen) ? null : scen, opts, asOf, ruleDoc);
  const contrib = !isNeeds(now) ? contribution(now, settings, asOf) : null;
  return (
    <section className={s.page} aria-labelledby="em-h">
      <PageHead id="em-h" title={t("swIntelGov.emTitle")}
        lede={t("swIntelGov.emLede")}
        actions={<DownloadDoc doc={doc} filename="emiratisation" />} />
      <Nav current="emiratisation" />
      <Card variant="flat" informational pad="sm">
        <p className={s.infoText}>{t("swIntelGov.wfBasis")}
          {settings.regime === "CBUAE_SECTOR" &&
            ` ${t("swIntelGov.emSectorNote")}`}</p>
      </Card>
      <RulePosition />
      {isNeeds(now) ? (
        <Card variant="tinted" tone="attention" container pad="md">
          <div className={s.stack} role="alert">
            {now.reasons.map((r) => <p key={r} className={s.infoText}>{r}</p>)}
            <p><a className={`${b.btn} ${b.secondary}`}
              href="#/intel/settings">
              {t("swIntelGov.emOpenSettings")}</a></p>
          </div>
        </Card>) : (<>
        <Strip items={[[t("swIntelGov.emCounted"), now.base],
          [t("swIntelGov.emNationals"), now.nationals],
          [t("swIntelGov.emShare"), <ExplainLink key="e"
            explanation={explainShare(now,
            settings, "now")}>{bpsText(now.shareBps)}</ExplainLink>],
          [settings.regime === "CBUAE_SECTOR" ? t("swIntelGov.emSectorFigure")
            : t("swIntelGov.emTarget"), bpsText(settings.targetBps ?? 0)],
          [t("swIntelGov.emGap"), <Fig key="g" id="gap-posts" say={say}
            keys={["emirati.band50.requiredRounding"]}>{now.gap}</Fig>]]} />
        <p className={s.muted}>{say("round.note")}</p>
        <p className={s.muted}>{t("swIntelGov.emRuleLine", { rule: word,
          source: settings.targetSource })}</p>
        {contrib !== null && (
          <Card variant="flat" container pad="sm">
            <p className={s.infoText} data-contribution="">
              {t("swIntelGov.emContribution")}{" "}
              <Money value={contrib.monthly} size="sm" />{" "}
              {t("swIntelGov.emAMonth")} {contrib.label}{" "}
              <RuleFlag say={say} keys={[
                "emirati.contribution.monthlyPerPostFils",
                "emirati.contribution.formula"]} /></p>
          </Card>)}
        <Card as="section" labelledBy="em-try" pad="md" container>
          <SectionHeader level={2} id="em-try"
            title={t("swIntelGov.emTry")} />
          <div className={s.row}>
            <label className={s.field}><span>{t("swIntelGov.emHires")}</span>
              <input className={s.input} type="number" min={0} max={50}
                value={hireN} onChange={(e) =>
                  setHireN(Math.max(0, Number(e.target.value) || 0))} />
            </label>
            <label className={s.check}><input type="checkbox" checked={hireEm}
              onChange={(e) => setHireEm(e.target.checked)} />
              {t("swIntelGov.emHiresNat")}</label>
          </div>
          <div className={s.row}>
            <label className={s.field}><span>{t("swIntelGov.emLeaves")}</span>
              <select className={s.input} value={leaver}
                onChange={(e) => setLeaver(e.target.value)}>
                <option value="">{t("swIntelGov.emNoOne")}</option>
                {seed.people.map((p) => <option key={p.id} value={p.id}>
                  {p.name}{p.uaeNational ? ` ${t("swIntelGov.emEmirati")}`
                    : ""}</option>)}
              </select></label>
            <label className={s.field}><span>
              {t("swIntelGov.emReclass")}</span>
              <select className={s.input} value={reclass}
                onChange={(e) => setReclass(e.target.value)}>
                <option value="">{t("swIntelGov.emNoRole")}</option>
                {seed.people.filter((p) => p.skilled).map((p) =>
                  <option key={p.id} value={p.id}>{p.jobTitle}, {p.name}
                  </option>)}
              </select></label>
          </div>
          {!isNeeds(scen) && (<>
            <Strip flat items={[[t("swIntelGov.emShareAfter"),
              bpsText(scen.after.shareBps)],
            [t("swIntelGov.emGapAfter"), scen.after.gap],
            [t("swIntelGov.emHeadcount"), scen.headcountDelta]]} />
            {scen.warnings.map((w) => (
              <Card key={w} variant="tinted" tone="attention" pad="sm">
                <p role="alert" className={s.infoText}>{w}</p>
              </Card>))}
          </>)}
        </Card>
        <Card as="section" labelledBy="em-opts" pad="md" container>
          <SectionHeader level={2} id="em-opts"
            title={t("swIntelGov.emOptionsHead")} />
          {isNeeds(opts) ? null : opts.length === 0 ? (
            <p className={s.muted}>{t("swIntelGov.emMet")}</p>) : (
            <div className={s.tableWrap}>
              <table className={s.table}>
                <caption className="visually-hidden">
                  {t("swIntelGov.emOptions")}</caption>
                <thead><tr><th scope="col">{t("swIntelGov.emHireAt")}</th>
                  <th scope="col" className={s.num}>
                    {t("swIntelGov.emColHires")}</th>
                  <th scope="col" className={s.num}>
                    {t("swIntelGov.emColBasic")}</th>
                  <th scope="col" className={s.num}>
                    {t("swIntelGov.emColYear")}</th>
                  <th scope="col"><span className="visually-hidden">
                    {t("swIntelGov.emColAction")}</span></th></tr></thead>
                <tbody>
                  {opts.map((o) => (
                    <tr key={o.grade}>
                      <td>{t("swIntelGov.emGradeStart",
                        { grade: o.grade })}</td>
                      <td className={s.num}>{o.posts}</td>
                      <td className={s.num}><Money value={o.monthly}
                        size="sm" /></td>
                      <td className={s.num}><Money value={o.firstYear}
                        size="sm" /></td>
                      <td><button type="button"
                        className={`${b.btn} ${b.secondary}`}
                        onClick={() => run({ op: "proposal",
                          kind: "emiratisation", by: actor, on: asOf,
                          title: `Hire ${String(o.posts)} Emirati ` +
                            `nationals at grade ${String(o.grade)}`,
                          summary: `Reaches the target (${String(
                            hiresToTarget(now.base, now.nationals,
                              settings.targetBps ?? 0))} posts). First ` +
                            `year ${formatAed(o.firstYear)}.`,
                          monthlyFils: o.monthly },
                        t("swIntelGov.emSaveToast"))}>
                        {t("swIntelGov.saveAsProposal")}</button></td>
                    </tr>))}
                </tbody>
              </table>
            </div>)}
          {settings.permitFeeFils === null && (
            <p className={s.muted}>{t("swIntelGov.emNoFee")}</p>)}
        </Card>
        <Proposals kind="emiratisation" />
      </>)}
    </section>
  );
}
