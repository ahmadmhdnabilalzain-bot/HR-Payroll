import { gccShare } from "@payroll/engine";
import { Closed } from "../intel/workforce/parts";
import { Nav } from "../intel/workforce/Nav";
import s from "../intel/workforce/intel.module.css";
import { Empty, PageHead } from "../ui/templates";
import { emirateName, EMIRATE_CODES, gccName } from "./data";
import { Fig, RuleFlag } from "./Fig";
import { emirateOf, sitesOf } from "./model";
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
    <div className={s.card} aria-labelledby="gcc-h" data-gcc="">
      <h2 id="gcc-h" className={s.h2}>{e.say("pn.gcc")}</h2>
      <p className={s.muted}>{e.say("pn.gccNote")}{" "}
        <RuleFlag keys={["emirati.countedNationalities"]} say={e.say} /></p>
      <p className={s.muted}>{e.say("pn.share")}{" "}
        <RuleFlag keys={["emirati.gcc.employerShareCapBps"]}
          say={e.say} /></p>
      {people.length === 0
        ? <Empty compact title={e.say("pn.none")} />
        : <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">{e.say("pn.gcc")}
            </caption>
            <thead><tr>
              <th scope="col">{e.say("c.person")}</th>
              <th scope="col">{e.say("pn.country")}</th>
              <th scope="col" className={s.num}>{e.say("pn.home")}</th>
              <th scope="col" className={s.num}>{e.say("pn.uae")}</th>
              <th scope="col" className={s.num}>{e.say("pn.extra")}</th>
            </tr></thead>
            <tbody>
              {people.map((r) => {
                const g = gccShare(r.gccCountry ?? "", e.asOf);
                const keys = g.ruleKeys;
                return (
                  <tr key={r.id}>
                    <th scope="row">{r.name}</th>
                    <td>{gccName(r.gccCountry ?? "", e.lang)}</td>
                    <td className={s.num}>{g.homeEmployerBps === null
                      ? e.say("pn.noRow") : <Fig id={`${r.id}-home`}
                        keys={keys.slice(0, 1)} say={e.say}>
                        {pct(g.homeEmployerBps)}</Fig>}</td>
                    <td className={s.num}>{g.employerBps === null ? "-"
                      : <Fig id={`${r.id}-uae`} keys={keys} say={e.say}>
                        {pct(g.employerBps)}</Fig>}</td>
                    <td className={s.num}>{g.employeeExtraBps === null
                      ? "-" : <Fig id={`${r.id}-extra`} keys={keys}
                        say={e.say}>{pct(g.employeeExtraBps)}</Fig>}</td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>}
      <p className={s.muted}>{e.say("pn.late")}{" "}
        <RuleFlag keys={["emirati.gcc.latePenaltyBpsPerDay"]}
          say={e.say} /></p>
      <p className={s.warn} role="note">{e.say("pn.unverified")}{" "}
        <RuleFlag keys={["emirati.gcc.capNetOfSupport",
          "emirati.gcc.governmentSupport",
          "emirati.gcc.gratuityAfterRegistration"]} say={e.say} /></p>
    </div>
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
    <div className={s.card} aria-labelledby="up-h" data-uae-pension="">
      <h2 id="up-h" className={s.h2}>{e.say("up.title")}</h2>
      <p className={s.note}>{on ? pw("rec.ledeOn") : e.say("up.lede")}
        {" "}
        <RuleFlag keys={["emirati.pension.cohortRule"]} say={e.say} /></p>
      <h3 className={s.cardTitle}>{e.say("up.emirates")}</h3>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">{e.say("up.emirates")}
          </caption>
          <thead><tr>
            <th scope="col">{e.say("up.site")}</th>
            <th scope="col" className={s.num}>{e.say("up.sites")}</th>
            <th scope="col">{e.say("up.emirate")}</th>
            <th scope="col">{e.say("up.fund")}</th></tr></thead>
          <tbody>
            {sites.map((x) => {
              const code = emirateOf(e.em, x.key);
              return (
                <tr key={x.key} data-site={x.key}>
                  <th scope="row">{x.text}</th>
                  <td className={s.num}>{x.count}</td>
                  <td>
                    <select className={s.input} disabled={!e.hr}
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
      <h3 className={s.cardTitle}>{e.say("up.needs")}</h3>
      <ul className={s.list}>
        {NEEDS.map((k, i) => (
          <li key={k} className={s.item}>
            <span>{e.say(k)}</span>
            <RuleFlag keys={NEED_KEYS[i] ?? []} say={e.say} />
          </li>))}
      </ul>
    </div>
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
    <section className={s.page} aria-labelledby="pn-h">
      <PageHead id="pn-h" title={e.say("pn.title")}
        lede={e.say("pn.lede")} />
      <Nav current="pension" />
      <Gcc />
      <National />
      {rates && <RateTable />}
    </section>
  );
}
