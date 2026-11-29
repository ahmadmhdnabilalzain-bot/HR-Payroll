import { formatAed } from "@payroll/engine";
import { useMemo, useState } from "react";
import { ExplainLink } from "../../components/explain";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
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
import { Closed, Strip, BASIS } from "./parts";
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
    ? "Skilled posts only" : "All staff";
  const doc = () => emiratiDoc({ target: settings.targetBps === null
    ? "not entered" : bpsText(settings.targetBps),
  source: settings.targetSource, rule: word,
  regime: settings.regime === "MOHRE_50" ? "MoHRE (50 or more staff)"
    : "CBUAE sector target", sector: settings.regime === "CBUAE_SECTOR" },
  now, isNeeds(scen) ? null : scen, opts, asOf, ruleDoc);
  const contrib = !isNeeds(now) ? contribution(now, settings, asOf) : null;
  return (
    <section className={s.page} aria-labelledby="em-h">
      <PageHead id="em-h" title="Emiratisation optimiser"
        lede={"The Emirati share against your target, the gap in posts and " +
          "what one hire or one departure changes. It never suggests " +
          "counting fewer people."}
        actions={<DownloadDoc doc={doc} filename="emiratisation" />} />
      <Nav current="emiratisation" />
      <p className={s.note}>{BASIS}{settings.regime === "CBUAE_SECTOR" &&
        " The target is a sector target, not a legal quota for this " +
        "company."}</p>
      <RulePosition />
      {isNeeds(now) ? (
        <div className={s.warn} role="alert">
          {now.reasons.map((r) => <p key={r}>{r}</p>)}
          <p><a className={`${b.btn} ${b.secondary}`}
            href="#/intel/settings">Open the settings</a></p>
        </div>) : (<>
        <Strip items={[["Counted", now.base],
          ["Emirati nationals", now.nationals],
          ["Share", <ExplainLink key="e" explanation={explainShare(now,
            settings, "now")}>{bpsText(now.shareBps)}</ExplainLink>],
          [settings.regime === "CBUAE_SECTOR" ? "Sector figure" : "Target",
            bpsText(settings.targetBps ?? 0)],
          ["Gap in posts", <Fig key="g" id="gap-posts" say={say}
            keys={["emirati.band50.requiredRounding"]}>{now.gap}</Fig>]]} />
        <p className={s.muted}>{say("round.note")}</p>
        <p className={s.muted}>Counting rule: {word}. Target source:{" "}
          {settings.targetSource}</p>
        {contrib !== null && (
          <p className={s.note} data-contribution="">Indicative
            contribution: <Money value={contrib.monthly} size="sm" /> a
            month. {contrib.label}{" "}
            <RuleFlag say={say} keys={[
              "emirati.contribution.monthlyPerPostFils",
              "emirati.contribution.formula"]} /></p>)}
        <div className={s.card}>
          <h2 className={s.h2}>Try a change</h2>
          <div className={s.row}>
            <label className={s.field}><span>Hires</span>
              <input className={s.input} type="number" min={0} max={50}
                value={hireN} onChange={(e) =>
                  setHireN(Math.max(0, Number(e.target.value) || 0))} />
            </label>
            <label className={s.check}><input type="checkbox" checked={hireEm}
              onChange={(e) => setHireEm(e.target.checked)} />Hires are
              Emirati nationals</label>
          </div>
          <div className={s.row}>
            <label className={s.field}><span>Someone leaves</span>
              <select className={s.input} value={leaver}
                onChange={(e) => setLeaver(e.target.value)}>
                <option value="">No one</option>
                {seed.people.map((p) => <option key={p.id} value={p.id}>
                  {p.name}{p.uaeNational ? " (Emirati)" : ""}</option>)}
              </select></label>
            <label className={s.field}><span>A role stops counting as
              skilled</span>
              <select className={s.input} value={reclass}
                onChange={(e) => setReclass(e.target.value)}>
                <option value="">No role</option>
                {seed.people.filter((p) => p.skilled).map((p) =>
                  <option key={p.id} value={p.id}>{p.jobTitle}, {p.name}
                  </option>)}
              </select></label>
          </div>
          {!isNeeds(scen) && (<>
            <Strip items={[["Share after", bpsText(scen.after.shareBps)],
              ["Gap after", scen.after.gap],
              ["Headcount change", scen.headcountDelta]]} />
            {scen.warnings.map((w) => <p key={w} className={s.warn}
              role="alert">{w}</p>)}
          </>)}
        </div>
        <div className={s.section}>
          <h2 className={s.h2}>Options to reach the target</h2>
          {isNeeds(opts) ? null : opts.length === 0 ? (
            <p className={s.muted}>The target is met, so there is nothing
              to propose. Only options that add Emirati posts are ever
              listed.</p>) : (
            <div className={s.tableWrap}>
              <table className={s.table}>
                <caption className="visually-hidden">Options</caption>
                <thead><tr><th scope="col">Hire at</th>
                  <th scope="col" className={s.num}>Emirati hires</th>
                  <th scope="col" className={s.num}>Monthly basic pay</th>
                  <th scope="col" className={s.num}>First year</th>
                  <th scope="col"><span className="visually-hidden">
                    Action</span></th></tr></thead>
                <tbody>
                  {opts.map((o) => (
                    <tr key={o.grade}>
                      <td>Grade {o.grade}, starting pay</td>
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
                        "Saved as a proposal for the General manager.")}>
                        Save as proposal</button></td>
                    </tr>))}
                </tbody>
              </table>
            </div>)}
          {settings.permitFeeFils === null && (
            <p className={s.muted}>Work-permit class and fee tables were not
              found in the text read, so no fee is included. Enter one with
              its source in the settings to include it.</p>)}
        </div>
        <Proposals kind="emiratisation" />
      </>)}
    </section>
  );
}
