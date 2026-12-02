import { fils } from "@payroll/engine";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { ExplainLink } from "../../components/explain";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { Card, SectionHeader, StatTile } from "../../ui/kit";
import { HandCoins, Landmark, UserPlus, Users, Wallet }
  from "../../ui/kit/icons";
import { Empty } from "../../ui/templates/Empty";
import { useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { deskOn } from "../flags";
import { PortNote } from "../PortNote";
import { Basis, Page } from "../ui";
import s from "./Hiroi.module.css";
import { demoRevenue } from "./demo-adapter";
import { hiroiDoc } from "./doc";
import { costExplain, payExplain, revExplain } from "./explain";
import { HiroiForm } from "./HiroiForm";
import { periodOf, picture, tenthsText, type Dept, type Picture }
  from "./model";
import { useWords, type Say } from "./words";

/**
 * `#/desk/hiroi`: cost per head by department from the payroll,
 * revenue per head where the company gave a revenue figure, and a
 * labelled estimate of payback for each open requisition. Revenue is
 * never assumed and never attributed to a person. Nothing here changes
 * a budget, a request or any pay.
 */
export function Hiroi(_p: { rest: string[] }) {
  const c = useDeskLite();
  const { state } = useDemo();
  const say = useWords();
  const { lang } = useLocale();
  const port = demoRevenue(state.sales, c.asOf, deskOn("sales"));
  const pic = picture(c, state, port.read({ ...periodOf(c.asOf),
    departmentIds: c.d.departments().map((d) => d.id) }));
  return (
    <Page id="hiroi" title={say("title")} lede={say("lede")}
      back={{ label: say("crumb"), href: hrefOf("home") }}
      state={pic.given === 0 ? { word: say("state.none") }
        : { word: say("state.some", { n: pic.given }), tone: "success" }}
      actions={<DownloadDoc filename={say("doc.file")}
        doc={() => hiroiDoc(pic, say, lang)} />}>
      <Top pic={pic} say={say} />
      <HiroiForm pic={pic} say={say} />
      <Departments pic={pic} say={say} />
      <Hires pic={pic} say={say} />
      <Basis>{say("basis")}</Basis>
    </Page>
  );
}

function Top(p: { pic: Picture; say: Say }) {
  const { pic, say } = p;
  const monthly = pic.depts.reduce((n, d) => n + d.monthly, 0n);
  const co = pic.company;
  return (
    <>
      <div className={s.totals}>
        <StatTile flat icon={Users} label={say("strip.heads")}
          value={co.heads} />
        <StatTile flat icon={Wallet} label={say("strip.cost")}
          value={<Money value={fils(monthly)} size="md" />} />
        <StatTile flat icon={Landmark} label={say("strip.company")}
          value={co.revenue === null ? say("strip.notGiven")
            : <Money value={co.revenue} size="md" />} />
        <StatTile flat icon={HandCoins} label={say("strip.perHead")}
          value={co.perHead === null ? say("strip.notGiven")
            : <Money value={co.perHead} size="md" />} />
        <StatTile flat icon={UserPlus} label={say("strip.open")}
          value={pic.hires.length} />
      </div>
      <PortNote adapter={pic.reading.adapter} />
    </>
  );
}

function Departments(p: { pic: Picture; say: Say }) {
  const { pic, say } = p;
  const { lang } = useLocale();
  const gap = say("dept.notGiven");
  return (
    <Card as="section" container labelledBy="hiroi-dept">
      <SectionHeader id="hiroi-dept" title={say("dept.label")} />
      <div className={s.tableWrap}>
        <table className={s.table} aria-label={say("dept.label")}>
          <thead><tr><th>{say("dept.name")}</th><th>{say("dept.heads")}</th>
            <th>{say("dept.monthly")}</th><th>{say("dept.costHead")}</th>
            <th>{say("dept.revenue")}</th><th>{say("dept.revHead")}</th>
            <th>{say("dept.source")}</th></tr></thead>
          <tbody>
            {pic.depts.map((d) => (
              <tr key={d.id}>
                <td>{d.name}</td><td>{d.heads}</td>
                <td><Money value={d.monthly} size="sm" /></td>
                <td>{d.costPerHead === null ? gap : <>
                  <Money value={d.costPerHead} size="sm" />{" "}
                  <Why d={d} say={say} which="cost" /></>}</td>
                <td>{d.revenue === null ? gap
                  : <Money value={d.revenue.fils} size="sm" />}</td>
                <td>{d.revenuePerHead === null ? gap : <>
                  <Money value={d.revenuePerHead} size="sm" />{" "}
                  <Why d={d} say={say} which="rev" /></>}</td>
                <td>{d.revenue === null ? gap : d.revenue.from === "entered"
                  ? say("dept.entered", { date: formatDate(d.revenue.on,
                    lang) }) : say("dept.port")}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Why(p: { d: Dept; say: Say; which: "cost" | "rev" }) {
  const { lang } = useLocale();
  const { d, say } = p;
  return (
    <ExplainLink explanation={p.which === "cost" ? costExplain(say, d)
      : revExplain(say, d, lang)}>
      {say("why")}<span className="visually-hidden"> {d.name}</span>
    </ExplainLink>
  );
}

function Hires(p: { pic: Picture; say: Say }) {
  const { pic, say } = p;
  const { lang } = useLocale();
  return (
    <Card as="section" container labelledBy="hiroi-hires">
      <SectionHeader id="hiroi-hires" title={say("hire.title")} />
      {pic.hires.length === 0 ? (
        <Empty compact title={say("empty.title")} why={say("empty.why")} />
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table} aria-label={say("hire.label")}>
            <thead><tr><th>{say("hire.req")}</th>
              <th>{say("dept.name")}</th><th>{say("hire.people")}</th>
              <th>{say("hire.annual")}</th><th>{say("hire.payback")}</th>
              </tr></thead>
            <tbody>
              {pic.hires.map((h) => {
                const dept = pic.depts.find((d) => d.id === h.deptId);
                return (
                  <tr key={h.id}>
                    <td><a href={itemHref("desk", deskItemId("hiroi",
                      h.id))}>{h.title}</a></td>
                    <td>{h.deptName}</td><td>{h.people}</td>
                    <td><Money value={h.annual} size="sm" /></td>
                    <td>{h.tenths === null || dept === undefined
                      ? say(`hire.${h.why ?? "no-revenue"}`) : <>
                        {say("hire.estimate")}:{" "}
                        {say("hire.months", { n: tenthsText(h.tenths) })}
                        {" "}<ExplainLink explanation={payExplain(say, h,
                          dept, lang)}>{say("why")}
                          <span className="visually-hidden"> {h.title}
                          </span></ExplainLink></>}</td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>)}
    </Card>
  );
}
