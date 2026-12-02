import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { mayAct } from "./access";
import { checkClash } from "./clash";
import { clashRulesOf, addDaysIso } from "./source";
import { candidatesFor, gigsOf, optedIn, requestsFor, sharedSkills,
  skillsOf, type Candidate, type Gig } from "./skills";
import {
  Avatar, Card, SectionHeader, StatusChip, type KitTone,
} from "../../ui/kit";
import { Empty } from "../../ui/templates";
import { SampleEmpty } from "../../ux/flow/SampleEmpty";
import { Basis, ClashNotes, Page, useAct, useOps } from "./ui";
import s from "./ops.module.css";
import { theEmployer } from "../../tenant/say";

const STATE_WORD = { suggested: "swIntelOps.skStateSuggested",
  confirmed: "swIntelOps.skStateConfirmed",
  edited: "swIntelOps.skStateEdited",
  typed: "swIntelOps.skStateTyped" } as const satisfies
  Record<string, MessageKey>;

const STATE_TONE: Record<keyof typeof STATE_WORD, KitTone> = {
  suggested: "info", confirmed: "positive", edited: "neutral",
  typed: "neutral" };

const STATUS_WORD: Record<Candidate["status"], MessageKey> = {
  none: "swIntelOps.skStatusNone", asked: "swIntelOps.skStatusAsked",
  yes: "swIntelOps.skStatusYes",
  unavailable: "swIntelOps.skStatusUnavailable" };

const STATUS_TONE: Record<Candidate["status"], KitTone> = {
  none: "neutral", asked: "info", yes: "positive", unavailable: "neutral" };

/**
 * `#/intel/skills` (My skills for everyone, the team's for managers and
 * HR). Skills are the person's own to confirm; the matcher reaches only
 * people who opted in, and only a "Yes" puts them on a gig.
 */
export function SkillsPage() {
  const c = useOps();
  const { t } = useLocale();
  const office = c.viewer.role === "hr" || c.viewer.role === "gm" ||
    c.viewer.role === "manager";
  const confirmed = skillsOf(c, c.viewer.me)
    .filter((r) => r.state !== "suggested").length;
  return (
    <Page id="intel-skills" title={office ? t("swIntelOps.skTitleOffice")
      : t("swIntelOps.skTitleMine")}
      state={{ word: t("swW2B.skConfirmedN", { n: String(confirmed) }),
        tone: confirmed > 0 ? "success" : "neutral" }}
      lede={t("swIntelOps.skLede")}>
      <Mine />
      {office && <Team />}
      <Basis>{t("swIntelOps.skBasis", { employer: theEmployer() })}</Basis>
    </Page>
  );
}

function Mine() {
  const c = useOps();
  const { t } = useLocale();
  const act = useAct();
  const me = c.viewer.me;
  const can = mayAct(c.viewer);
  const [typed, setTyped] = useState("");
  const on = optedIn(c, me);
  const rows = skillsOf(c, me);
  const asks = requestsFor(c, me);
  const set = (key: string, name: string, level: number | null,
    said: string): void => act.log({ kind: "skill-set", employeeId: me,
    skillId: key, level, name }, said);
  return (
    <Card as="section" labelledBy="sk-mine" container>
      <SectionHeader level={2} id="sk-mine" title={t("swIntelOps.skYours")} />
      <label className={s.check}>
        <input type="checkbox" checked={on} disabled={!can}
          onChange={(e) => act.log({ kind: "skill-opt", employeeId: me,
            optIn: e.target.checked }, e.target.checked
            ? t("swIntelOps.skOptIn") : t("swIntelOps.skOptOut"))} />
        {t("swIntelOps.skOptLabel")}
      </label>
      <ul className={s.list} aria-label={t("swIntelOps.skYours")}>
        {rows.map((r) => (
          <Card as="li" variant="flat" pad="md" key={r.key} container>
            <div className={s.cardHead}>
              <SectionHeader level={3} title={r.name} />
              <StatusChip tone={STATE_TONE[r.state]}>
                {t(STATE_WORD[r.state])}</StatusChip>
            </div>
            <p className={s.meta}>{t("swIntelOps.skLevelOf",
              { level: r.level, source: r.source })}</p>
            {can && (
              <div className={s.actions}>
                {r.state === "suggested" && (
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    onClick={() => set(r.key, r.name, r.level,
                      t("swIntelOps.skConfirmed"))}>
                    {t("swIntelOps.skConfirm")}</button>)}
                <label className={s.field}>
                  <span className="visually-hidden">
                    {t("swIntelOps.skLevelFor", { name: r.name })}</span>
                  <select className={s.input} value={r.level}
                    onChange={(e) => set(r.key, r.name,
                      Number(e.target.value), t("swIntelOps.skLevelChanged"))}>
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {t("swIntelOps.skLevelN", { n })}</option>))}
                  </select></label>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => set(r.key, r.name, null,
                    t("swIntelOps.skRemoved"))}>
                  {t("swIntelOps.cmnRemove")}</button>
              </div>)}
          </Card>))}
        {rows.length === 0 && (
          <li className={s.muted}>{t("swIntelOps.skNone")}</li>)}
      </ul>
      {can && (
        <div className={s.row}>
          <label className={s.field}>
            <span>{t("swIntelOps.skAddLabel")}</span>
            <input className={s.input} value={typed}
              onChange={(e) => setTyped(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={typed.trim() === ""}
            onClick={() => { set(`typed:${typed.trim()}`, typed.trim(), 2,
              t("swIntelOps.skAdded")); setTyped(""); }}>
            {t("swIntelOps.skAddBtn")}</button>
        </div>)}
      {asks.length > 0 && (
        <>
          <SectionHeader level={3} title={t("swIntelOps.skAsks")} />
          <ul className={s.list}>
            {asks.map((g) => (
              <Card as="li" variant="flat" pad="md" key={g.id} container>
                <SectionHeader level={3} title={g.title} />
                <p className={s.meta}>{t("swIntelOps.skAskRow",
                  { name: c.name(g.postedBy), days: String(g.days),
                    from: g.from, to: g.to })}</p>
                <div className={s.actions}>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    onClick={() => act.log({ kind: "gig-answer", gigId: g.id,
                      employeeId: me, yes: true }, t("swIntelOps.skSaidYes"))}>
                    {t("swIntelOps.skYesBtn")}</button>
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => act.log({ kind: "gig-answer", gigId: g.id,
                      employeeId: me, yes: false },
                      t("swIntelOps.skAnswerSent"))}>
                    {t("swIntelOps.skNotNow")}</button>
                </div>
              </Card>))}
          </ul>
        </>)}
    </Card>
  );
}

function Team() {
  const c = useOps();
  const { t } = useLocale();
  const people = c.viewer.role === "manager"
    ? c.staff.filter((p) => c.viewer.reports.has(p.id)) : c.staff;
  const catalogue = c.d.talent.skills();
  const [find, setFind] = useState(catalogue[0]?.id ?? "");
  const holders = people.map((p) => ({ p, opted: optedIn(c, p.id),
    got: sharedSkills(c, p.id).find((x) => x.key === find) }));
  return (
    <>
      <Card as="section" labelledBy="sk-find" container>
        <SectionHeader level={2} id="sk-find" title={t("swIntelOps.skWho")} />
        <label className={s.field}><span>{t("swIntelOps.skSkill")}</span>
          <select className={s.input} value={find}
            onChange={(e) => setFind(e.target.value)}>
            {catalogue.map((k) => (
              <option key={k.id} value={k.id}>{k.name}</option>))}
          </select></label>
        <ul className={s.list} aria-label={t("swIntelOps.skHoldersAria")}>
          {holders.filter((h) => h.got !== undefined).map((h) => (
            <Card as="li" variant="flat" pad="md" key={h.p.id}
              informational>
              <div className={s.personHead}>
                <Avatar id={h.p.id} name={h.p.name.en} size={32} />
                <SectionHeader level={3} title={h.p.name.en} />
              </div>
              <p className={s.meta}>{t("swIntelOps.skHolderLine",
                { level: h.got?.level ?? "" })}</p>
            </Card>))}
          {holders.every((h) => h.got === undefined) && (
            <li><Empty compact title={t("swW2B.skNoHoldersTitle")}
              why={t("swW2B.skNoHoldersWhy", {
                a: String(holders.filter((h) => !h.opted).length),
                b: String(holders.length) })} /></li>)}
        </ul>
      </Card>
      <Gigs />
    </>
  );
}

function Gigs() {
  const c = useOps();
  const { t } = useLocale();
  const act = useAct();
  const can = mayAct(c.viewer);
  const catalogue = c.d.talent.skills();
  const [title, setTitle] = useState("");
  const [need, setNeed] = useState<string[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [days, setDays] = useState("3");
  const gigs = gigsOf(c);
  const warn = from === "" ? [] : checkClash({ date: from, kind: "deadline" },
    clashRulesOf(c));
  const post = (): void => {
    const gigId = act.nextId("gig");
    act.log({ kind: "gig-post", gigId, title: title.trim(), skills: need,
      days: Math.max(1, Number(days) || 1), from, to: to === "" ? from
        : to }, t("swIntelOps.skPosted"));
    setTitle(""); setNeed([]); setFrom(""); setTo("");
  };
  return (
    <Card as="section" labelledBy="sk-gigs" container>
      <SectionHeader level={2} id="sk-gigs" title={t("swIntelOps.skGigs")} />
      <p className={s.muted}>{t("swIntelOps.skGigsNote")}</p>
      {can && (
        <div className={s.form}>
          <label className={s.field}><span>{t("swIntelOps.skProject")}</span>
            <input className={s.input} value={title}
              onChange={(e) => setTitle(e.target.value)} /></label>
          <fieldset className={s.group}>
            <legend className={s.groupTitle}>{t("swIntelOps.skNeeds")}</legend>
            <ul className={s.names}>
              {catalogue.map((k) => (
                <li key={k.id}><label className={s.check}>
                  <input type="checkbox" checked={need.includes(k.id)}
                    onChange={(e) => setNeed(e.target.checked
                      ? [...need, k.id] : need.filter((x) => x !== k.id))} />
                  {k.name}</label></li>))}
            </ul>
          </fieldset>
          <div className={s.row}>
            <label className={s.field}><span>{t("swIntelOps.cmnFrom")}</span>
              <input type="date" className={s.input} value={from}
                onChange={(e) => { setFrom(e.target.value);
                  if (to === "") setTo(addDaysIso(e.target.value, 4)); }} />
            </label>
            <label className={s.field}><span>{t("swIntelOps.cmnTo")}</span>
              <input type="date" className={s.input} value={to}
                onChange={(e) => setTo(e.target.value)} /></label>
            <label className={s.field}><span>{t("swIntelOps.skDays")}</span>
              <input type="number" min={1} className={s.input} value={days}
                onChange={(e) => setDays(e.target.value)} /></label>
          </div>
          <ClashNotes warnings={warn} name={c.name} />
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={title.trim() === "" || need.length === 0 ||
              from === ""} onClick={post}>
            {t("swIntelOps.skPostBtn")}</button>
        </div>)}
      <ul className={s.list} aria-label={t("swIntelOps.skGigsAria")}>
        {gigs.map((g) => <GigCard key={g.id} g={g} can={can} />)}
        {gigs.length === 0 && <li><SampleEmpty kind="gigs" compact
          title={t("swW2B.skNoGigsTitle")} /></li>}
      </ul>
    </Card>
  );
}

function GigCard(p: { g: Gig; can: boolean }) {
  const c = useOps();
  const { t } = useLocale();
  const act = useAct();
  const names = c.d.talent.skills();
  const cands = candidatesFor(c, p.g);
  const word = (k: string): string => names.find((x) => x.id === k)?.name ??
    k;
  return (
    <Card as="li" variant="flat" pad="md" container>
      <div className={s.cardHead}>
        <SectionHeader level={3} title={p.g.title} />
        <StatusChip tone="neutral">{t("swIntelOps.skGigPill", { from: p.g.from,
          to: p.g.to, days: String(p.g.days) })}</StatusChip>
      </div>
      <p className={s.meta}>{t("swIntelOps.skNeedsLine",
        { list: p.g.skills.map(word).join(", ") })}</p>
      <ul className={s.list} aria-label={t("swIntelOps.skSuggestedFor",
        { title: p.g.title })}>
        {cands.map((x) => (
          <li key={x.employeeId} className={s.cardHead}>
            <span className={s.personHead}>
              <Avatar id={x.employeeId} name={c.name(x.employeeId)} size={24} />
              <span>{c.name(x.employeeId)}
                <span className={s.meta}>{` ${t("swIntelOps.skFits", {
                  fit: String(x.fit), total: String(p.g.skills.length),
                  matched: x.matched.map(word).join(", ") })}`}</span></span>
            </span>
            <span className={s.actions}>
              <StatusChip tone={STATUS_TONE[x.status]}>
                {t(STATUS_WORD[x.status])}</StatusChip>
              {p.can && x.status === "none" && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => act.log({ kind: "gig-ask", gigId: p.g.id,
                    employeeId: x.employeeId }, t("swIntelOps.skRequestSent"))}>
                  {t("swIntelOps.skAskBtn",
                    { name: c.name(x.employeeId).split(" ")[0] ?? "" })}
                </button>)}
            </span>
          </li>))}
        {cands.length === 0 && (
          <li><Empty compact title={t("swW2B.skNoFitTitle")} /></li>)}
      </ul>
    </Card>
  );
}
