import { useState, type ReactNode } from "react";
import { hrefOf } from "../../demo/route";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Card, SectionHeader, StatTile } from "../../ui/kit";
import {
  Banknote, Clock, CircleDashed, LayoutGrid, TrendingDown, Users,
  type LucideIcon,
} from "../../ui/kit/icons";
import { Money } from "../../ui/Money";
import { Empty } from "../../ui/templates/Empty";
import { useDeskLite } from "../ctx";
import { Basis, Page, Pill, useDo } from "../ui";
import s from "../desk.module.css";
import { spaceDoc } from "./doc";
import {
  DAYS, IDEA, picture, shownTeams, SMALL_TEAM, whyOf, type FigureId,
  type Picture,
} from "./model";
import { Settings } from "./Settings";
import r from "./space.module.css";
import { WhyButton, WhyDrawer, type Open } from "./Why";
import { useWords, type Say } from "./words";

const one = (tenths: number): string => (tenths / 10).toFixed(1);

/**
 * `#/desk/space`: how many desks the office days people declare really
 * need, from declared days only (no Wi-Fi, badge or location data and
 * no one watched). The output is a proposal for sharing desks, booked
 * as a task for HR or the General manager; nothing is applied. A
 * saving in money appears only once the company sets a desk cost.
 */
export function Space(p: { rest: string[] }) {
  const c = useDeskLite();
  const say = useWords();
  const act = useDo();
  const { lang } = useLocale();
  const pic = picture(c);
  const co = pic.company;
  const [open, setOpen] = useState<Open | null>(null);
  const dayName = (d: number): string => say(`d.${String(d)}`);
  const fig = (id: FigureId, label: string, value: ReactNode,
    icon: LucideIcon): ReactNode => (
    <StatTile flat icon={icon} label={label} informational={false}
      value={<span className={r.figure}>
        <span>{value}</span>
        <WhyButton say={say} fig={label} onOpen={() => setOpen({ fig: label,
          lines: whyOf(id, pic, lang, dayName) })} />
      </span>} />);
  const book = (): void => {
    const other = personFor(c.d, c.viewer.role === "hr" ? "gm" : "hr");
    act.book({ title: say("pr.taskTitle"), assigneeId: other,
      dueDate: c.asOf, note: say("pr.taskNote", { keep: co.proposed,
        desks: co.desks, ratio: one(co.shareTenths), n: co.saving }) },
    { idea: IDEA, kind: "space-book", ref: "company" }, say("pr.said"));
  };
  return (
    <Page id="space" title={say("t.title")} lede={say("t.lede")}
      state={pic.booked !== null ? { word: say("t.stateBooked"),
        tone: "success" } : co.saving > 0 ? { word: say("t.stateSome"),
        tone: "warning" } : { word: say("t.stateNone"), tone: "success" }}
      {...(p.rest.length === 0 ? {} : { back: { label: say("t.title"),
        href: hrefOf("desk", "space") } })}
      actions={<DownloadDoc filename="office-space"
        doc={() => spaceDoc(pic, lang)} />}>
      <div className={r.stats}>
        {fig("desks", say("f.desks"), co.desks, LayoutGrid)}
        {fig("peak", say("f.peak"), co.peak, Users)}
        {fig("avg", say("f.avg"), one(co.avgTenths), Clock)}
        {fig("idle", say("f.idle"), `${String(co.idlePct)}%`, CircleDashed)}
        {fig("saving", say("f.saving"), co.saving, TrendingDown)}
        {fig("cost", say("f.cost"), pic.costSaving === null
          ? say("f.notComputed") : <Money value={pic.costSaving} />,
        Banknote)}
      </div>
      {pic.costSaving === null && <p className={s.muted}>
        {say("f.costHint")}</p>}
      <Days pic={pic} say={say} />
      <Teams pic={pic} say={say} />
      <Zones pic={pic} say={say} />
      <Card as="section" labelledBy="space-prop" pad="md"
        informational={co.saving <= 0}>
        <SectionHeader level={2} id="space-prop" title={say("sec.prop")} />
        {co.saving <= 0 ? (
          <Empty compact title={say("pr.noneTitle")}
            why={say("pr.noneWhy")} />
        ) : (
          <>
            <Proposal pic={pic} say={say} />
            <div className={s.actions}>
              {pic.booked === null ? (
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={book}>{say("pr.book")}</button>
              ) : <Pill>{say("pr.booked")}</Pill>}
            </div>
          </>)}
      </Card>
      <Settings pic={pic} />
      <Basis>{say("basis")}</Basis>
      <WhyDrawer say={say} open={open} onClose={() => setOpen(null)} />
    </Page>
  );
}

function Days(p: { pic: Picture; say: Say }) {
  const { say, pic } = p;
  return (
    <Card as="section" labelledBy="space-days" pad="md" informational>
      <SectionHeader level={2} id="space-days" title={say("sec.days")} />
      <div className={s.tableWrap}>
        <table className={`${s.table} ${r.rows}`}
          aria-label={say("sec.days")}>
          <thead><tr><th>{say("c.day")}</th><th>{say("c.need")}</th>
            <th>{say("c.desks")}</th><th>{say("c.idle")}</th></tr></thead>
          <tbody>
            {DAYS.map((d) => (
              <tr key={d}>
                <td>{say(`d.${String(d)}`)}</td>
                <td>{pic.company.need[d]}</td><td>{pic.company.desks}</td>
                <td>{Math.max(0, pic.company.desks -
                  pic.company.need[d]!)}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Teams(p: { pic: Picture; say: Say }) {
  const { say } = p;
  const { lang } = useLocale();
  return (
    <Card as="section" labelledBy="space-teams" pad="md" informational>
      <SectionHeader level={2} id="space-teams" title={say("sec.teams")} />
      <div className={s.tableWrap}>
        <table className={`${s.table} ${r.rows}`}
          aria-label={say("sec.teams")}>
          <thead><tr><th>{say("c.team")}</th><th>{say("c.site")}</th>
            <th>{say("c.people")}</th>
            {DAYS.map((d) => <th key={d}>{say(`d.${String(d)}`)}</th>)}
            <th>{say("c.source")}</th></tr></thead>
          <tbody>
            {shownTeams(p.pic).map((t) => (
              <tr key={t.key}>
                <td>{t.name[lang]}</td><td>{t.site}</td>
                <td>{t.headcount}</td>
                {DAYS.map((d) => <td key={d}>{t.need[d]}</td>)}
                <td>{t.key === "small" ? "" : say(`src.${t.source}`)}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
      <p className={s.muted}>{say("tm.note", { n: SMALL_TEAM })}</p>
    </Card>
  );
}

function Zones(p: { pic: Picture; say: Say }) {
  const { say } = p;
  const { lang } = useLocale();
  return (
    <Card as="section" labelledBy="space-zones" pad="md" informational>
      <SectionHeader level={2} id="space-zones" title={say("sec.zones")} />
      <div className={s.tableWrap}>
        <table className={`${s.table} ${r.rows}`}
          aria-label={say("sec.zones")}>
          <thead><tr><th>{say("z.zone")}</th><th>{say("c.site")}</th>
            <th>{say("z.desks")}</th><th>{say("c.source")}</th></tr></thead>
          <tbody>
            {p.pic.zones.map((z) => (
              <tr key={z.id}>
                <td>{z.name[lang]}</td><td>{z.site}</td><td>{z.desks}</td>
                <td>{say(z.source === "entered" ? "z.entered"
                  : "z.sample")}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Proposal(p: { pic: Picture; say: Say }) {
  const { say, pic } = p;
  const co = pic.company;
  return (
    <div className={s.tableWrap}>
      <table className={`${s.table} ${r.rows}`}
        aria-label={say("sec.prop")}>
        <thead><tr><th>{say("pr.site")}</th><th>{say("pr.now")}</th>
          <th>{say("pr.peak")}</th><th>{say("pr.keep")}</th>
          <th>{say("pr.free")}</th><th>{say("pr.ratio")}</th></tr></thead>
        <tbody>
          {pic.sites.map((x) => (
            <tr key={x.site}>
              <td>{x.site}</td><td>{x.desks}</td><td>{x.peak}</td>
              <td>{x.proposed}</td><td>{x.saving}</td>
              <td>{one(x.shareTenths)}</td>
            </tr>))}
          <tr>
            <td>{say("pr.company")}</td><td>{co.desks}</td>
            <td>{co.peak}</td><td>{co.proposed}</td><td>{co.saving}</td>
            <td>{one(co.shareTenths)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
