import { gccShare } from "@payroll/engine";
import { Closed } from "../intel/workforce/parts";
import { Nav } from "../intel/workforce/Nav";
import { Empty } from "../ui/templates";
import { Avatar, Card, SectionHeader } from "../ui/kit";
import { emirateName, EMIRATE_CODES, gccName } from "./data";
import { Fig, RuleFlag } from "./Fig";
import { emirateOf, sitesOf } from "./model";
import { PageTop } from "./PageTop";
import css from "./pages.module.css";
import { useEmirati } from "./useEmirati";
import { GccRecords } from "../pension/GccRecords";
import { PensionRecords } from "../pension/PensionRecords";
import { RateTable } from "../pension/RateTable";
import { pensionSettingsOf } from "../pension/state";
import { useWords as usePensionWords } from "../pension/words";
import type { WordKey } from "./words";

const NEEDS: WordKey[] = ["up.n1", "up.n2", "up.n3", "up.n4", "up.n5",
  "up.n6", "up.n7"];
const NEED_KEYS: readonly (readonly string[])[] = [
  ["emirati.pension.cohortRule"], ["emirati.pension.cohortRule"],
  ["emirati.pension.cohortRule"], ["emirati.pension.emirateFund." +
    "earlierInsured"], ["emirati.pension.dl57.salaryBase"],
  ["emirati.pension.cohortRule"], ["emirati.pension.cohortRule"]];

const pct = (bps: number | null): string => bps === null ? "-"
  : `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 1)}%`;

function Gcc() {
  const e = useEmirati();
  const people = e.recs.filter((r) => r.group === "gcc");
  return (
    <Card as="section" labelledBy="gcc-h" container pad="md">
      <div className={css.stack}>
        <SectionHeader level={2} id="gcc-h" title={e.say("pn.gcc")} />
        <p className={css.muted}>{e.say("pn.gccNote")}{" "}
          <RuleFlag keys={["emirati.countedNationalities"]} say={e.say} /></p>
        <p className={css.muted}>{e.say("pn.share")}{" "}
          <RuleFlag keys={["emirati.gcc.employerShareCapBps"]}
            say={e.say} /></p>
        {people.length === 0
          ? <Empty compact title={e.say("pn.none")} />
          : <div className={css.tableWrap}>
            <table className={css.table}>
              <caption className="visually-hidden">{e.say("pn.gcc")}
              </caption>
              <thead><tr>
                <th scope="col">{e.say("c.person")}</th>
                <th scope="col">{e.say("pn.country")}</th>
                <th scope="col" className={css.num}>{e.say("pn.home")}</th>
                <th scope="col" className={css.num}>{e.say("pn.uae")}</th>
                <th scope="col" className={css.num}>{e.say("pn.extra")}</th>
              </tr></thead>
              <tbody>
                {people.map((r) => {
                  const g = gccShare(r.gccCountry ?? "", e.asOf);
                  const keys = g.ruleKeys;
                  return (
                    <tr key={r.id}>
                      <th scope="row"><span className={css.head}>
                        <Avatar id={r.id} name={r.name} size={24} />
                        {r.name}</span></th>
                      <td>{gccName(r.gccCountry ?? "", e.lang)}</td>
                      <td className={css.num}>{g.homeEmployerBps === null
                        ? e.say("pn.noRow") : <Fig id={`${r.id}-home`}
                          keys={keys.slice(0, 1)} say={e.say}>
                          {pct(g.homeEmployerBps)}</Fig>}</td>
                      <td className={css.num}>{g.employerBps === null ? "-"
                        : <Fig id={`${r.id}-uae`} keys={keys} say={e.say}>
                          {pct(g.employerBps)}</Fig>}</td>
                      <td className={css.num}>{g.employeeExtraBps === null
                        ? "-" : <Fig id={`${r.id}-extra`} keys={keys}
                          say={e.say}>{pct(g.employeeExtraBps)}</Fig>}</td>
                    </tr>);
                })}
              </tbody>
            </table>
          </div>}
        <p className={css.muted}>{e.say("pn.late")}{" "}
          <RuleFlag keys={["emirati.gcc.latePenaltyBpsPerDay"]}
            say={e.say} /></p>
        <p className={css.warn} role="note">{e.say("pn.unverified")}{" "}
          <RuleFlag keys={["emirati.gcc.capNetOfSupport",
            "emirati.gcc.governmentSupport",
            "emirati.gcc.gratuityAfterRegistration"]} say={e.say} /></p>
      </div>
    </Card>
  );
}

function fundWord(code: string | null): WordKey {
  if (code === null) return "up.fundUnknown";
  return code === "AD" ? "up.fundCapital" : "up.fundFederal";
}

function National() {
  const e = useEmirati();
  const sites = sitesOf(e.seed.people);
  const pw = usePensionWords();
  const on = pensionSettingsOf(e.state).computePension;
  return (
    <Card as="section" labelledBy="up-h" container pad="md">
      <div className={css.stack}>
        <SectionHeader level={2} id="up-h" title={e.say("up.title")} />
        <p className={css.note}>{on ? pw("rec.ledeOn") : e.say("up.lede")}
          {" "}
          <RuleFlag keys={["emirati.pension.cohortRule"]} say={e.say} /></p>
        <SectionHeader level={3} title={e.say("up.emirates")} />
        <div className={css.tableWrap}>
          <table className={css.table}>
            <caption className="visually-hidden">{e.say("up.emirates")}
            </caption>
            <thead><tr>
              <th scope="col">{e.say("up.site")}</th>
              <th scope="col" className={css.num}>{e.say("up.sites")}</th>
              <th scope="col">{e.say("up.emirate")}</th>
              <th scope="col">{e.say("up.fund")}</th></tr></thead>
            <tbody>
              {sites.map((x) => {
                const code = emirateOf(e.em, x.key);
                return (
                  <tr key={x.key} data-site={x.key}>
                    <th scope="row">{x.text}</th>
                    <td className={css.num}>{x.count}</td>
                    <td>
                      <select className={css.input} disabled={!e.hr}
                        aria-label={e.say("co.emirate", { site: x.text })}
                        value={code ?? ""}
                        onChange={(ev) => e.run({ op: "emirate", site: x.key,
                          code: ev.target.value }, "toast.saved")}>
                        <option value="">{e.say("co.emirateUnset")}</option>
                        {EMIRATE_CODES.map((c) => <option key={c} value={c}>
                          {emirateName(c, e.lang)}</option>)}</select></td>
                    <td>{e.say(fundWord(code))}{" "}
                      {code !== null && <RuleFlag
                        keys={["emirati.pension.cohortRule"]}
                        say={e.say} />}</td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>
        <PensionRecords />
        <GccRecords />
        <SectionHeader level={3} title={e.say("up.needs")} />
        <ul className={css.list}>
          {NEEDS.map((k, i) => (
            <li key={k} className={css.item}>
              <span>{e.say(k)}</span>
              <RuleFlag keys={NEED_KEYS[i] ?? []} say={e.say} />
            </li>))}
        </ul>
      </div>
    </Card>
  );
}

/** `#/intel/pension`: GCC nationals and the UAE-national pension list. */
export function PensionPage() {
  const e = useEmirati();
  if (!e.state.intel.flags["intel.emiratisation"]) return <Closed off />;
  if (!e.office) return <Closed off={false} />;
  // The dated GPSSA rate table: HR and the General manager only (as the
  // pension settings are), while Compute pension and its own switch are on.
  const rates = (e.state.role === "hr" || e.state.role === "gm") &&
    pensionSettingsOf(e.state).computePension &&
    e.state.featureOn["pension-extras"];
  return (
    <section className={css.page} aria-label={e.say("pn.title")}>
      <PageTop title={e.say("pn.title")} lede={e.say("pn.lede")} />
      <Nav current="pension" />
      <Gcc />
      <National />
      {rates && <RateTable />}
    </section>
  );
}
