import { PersonBand } from "../benchmarks/PersonBand";
import { ResignBadge } from "../resign/Status";
import { FlagsFor } from "../hrflags/RedFlag";
import { EmiratiProfile } from "../emirati/ProfileBlock";
import { profileCount } from "../warnings/model";
import { detailsFor } from "../demo/people-overlay";
import { EquipmentSection } from "../it/Equipment";
import { RecognitionSection } from "../engage/ProfileRecognition";
import { AppraisalHistory } from "./appraisal/TrendChart";
import { PipPanel } from "../perf/pip/PipPanel";
import { viewerOf } from "../perf/feedback/common";
import { feedFor, lineManagerOf } from "../perf/feedback/selectors";
import { competencyOptions, gapFor } from "../perf/competency/selectors";
import { canSeeGaps } from "../perf/competency/access";
import { HistoryList } from "./PeopleHistory";
import { docLinkOf } from "../docs/catalogue";
import { itemHref } from "../item/href";
import type { ReactNode } from "react";
import type { Person } from "../demo/data/people-types";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import {
  annualNow,
  canSee,
  canSeePay,
  personFor,
  requestRows,
  usedHalves,
} from "../demo/time-off";
import { formatMonth } from "../i18n/format";
import type { MessageKey } from "../i18n/t";
import { useLocale } from "../i18n/LocaleProvider";
import { Footnote } from "../components/explain";
import b from "../ui/button.module.css";
import { canBeEnded, mayStartExit } from "./moves/exitAccess";
import { Money } from "../ui/Money";
import { useMaskText } from "../ui/mask";
import { openItemsOf, severityOf } from "./attention";
import { shortBranch } from "./filter";
import { EmiratesId } from "./EmiratesId";
import { plainOnly } from "../payrun/FixStep";
import { lastFour } from "./Payslip";
import { useRoll } from "./useRoll";
import {
  countryName,
  dayCountText,
  dayText,
  daysText,
  expiryWord,
  PERF_W,
  statusLong,
  statusTone,
  type Tone,
} from "./words";
import p from "./page.module.css";
import s from "./Profile.module.css";
import { Onion } from "../ux/people/Onion";
import { Avatar } from "../ui/Avatar";
import { Card } from "../ui/kit/Card";
import { KitIcon } from "../ui/kit/KitIcon";
import { SectionHeader } from "../ui/kit/SectionHeader";
import { StatTile } from "../ui/kit/StatTile";
import { StatusChip } from "../ui/kit/StatusChip";
import { Timeline } from "../ui/kit/Timeline";
import {
  CalendarDays, ChevronRight, Clock, FileText, Landmark, ListChecks,
  LogOut, UserPlus, Wallet, type LucideIcon,
} from "../ui/kit/icons";
import type { KitTone } from "../ui/kit/tone";
import { GradeChip, ReportsToLine } from "../ui/GradeChip";
import { Kpis, PersonRequests, Reporting } from "./Reporting";
import { MoreMenu, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { useItemLink } from "../ui/RowLink";
import { mayOpen } from "../nav/registry";
import { seatOf, type Viewer } from "../nav/seats";

/** A route's href when the role may open it, else undefined. */
function openable(role: Viewer, section: Parameters<typeof hrefOf>[0],
  ...rest: string[]): string | undefined {
  return mayOpen(role, { section, rest } as Parameters<typeof mayOpen>[1])
    ? hrefOf(section, ...rest) : undefined;
}

/** A list row that opens its record when there is one (dc3). */
function Go(q: { href: string | undefined; className?: string | undefined;
  /** A line with nothing to open is information only (history). */
  info?: boolean; children: ReactNode }) {
  const r = useItemLink({ href: q.href });
  if (q.href === undefined) {
    return (
      <li className={q.className}
        {...(q.info === true ? { "data-static": "" } : {})}>{q.children}</li>
    );
  }
  return (
    <li {...r} className={[q.className, r.className].filter(Boolean)
      .join(" ")}>{q.children}</li>
  );
}

function years(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const y = (ty ?? 0) - (fy ?? 0);
  const before = (tm ?? 0) < (fm ?? 0) ||
    ((tm ?? 0) === (fm ?? 0) && (td ?? 0) < (fd ?? 0));
  return before ? y - 1 : y;
}

/**
 * One person. Under the name, three facts in a row (net pay, annual
 * leave left, years of service); then open items, pay, time off,
 * employment and documents as grouped lists on 8 columns, and on the
 * right 4 the next action and the person's history. Pay only for HR,
 * the GM and the person.
 */
/** The profile's views: one hub, a tab per part of the record. */
const VIEWS = [
  { id: "", label: "swPeopleRest.profileViewOverview" },
  { id: "job", label: "swPeopleRest.profileViewJob" },
  { id: "pay", label: "swPeopleRest.profileViewPay" },
  { id: "documents", label: "swPeopleRest.profileViewDocuments" },
  { id: "equipment", label: "swPeopleRest.profileViewEquipment" },
  { id: "leave", label: "swPeopleRest.profileViewLeave" },
  { id: "requests", label: "swPeopleRest.profileViewRequests" },
  { id: "kpis", label: "swPeopleRest.profileViewKpis" },
  { id: "timeline", label: "swPeopleRest.profileViewTimeline" },
] as const;
export const PROFILE_VIEWS: readonly string[] = VIEWS.map((v) => v.id)
  .filter((v) => v !== "");

export function Profile(q: { id: string; view?: string | undefined }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const x = data.people.person(q.id);
  if (x === null) return null;
  const me = personFor(data, state.role) === x.id;
  const backKey: MessageKey = state.role === "manager" ? "people.backTeam"
    : "people.back";
  const pay = canSeePay(data, state, x.id);
  const views = VIEWS.filter((v) => v.id !== "pay" || pay);
  const view = views.some((v) => v.id === q.view) ? q.view ?? "" : "";
  const all = view === "";
  const on = (...ids: string[]): boolean => all || ids.includes(view);
  return (
    <div className={`${p.page} ${s.page}`}>
      <header className={s.header}>
        <div data-record-head="">
          <PageHead title={x.name[lang]}
            crumbs={state.role === "employee" ? undefined
              : [{ label: t(backKey), href: hrefOf("people") }]}
            band={<Cover person={x} />}
            lede={`${x.role[lang]} · ${x.department[lang]} · ` +
              `${shortBranch(x.branch[lang])}` +
              (me ? ` · ${t("people.you")}` : "")}
            badge={<>
              <GradeChip id={x.id} />
              {x.status !== "active" && (
                <StatusChip tone={TONE[statusTone(x)]}>
                  {statusLong(x, t, lang)}
                </StatusChip>)}
              <ResignBadge id={x.id} />
              <FlagsFor employeeId={x.id} />
            </>}
            meta={<ReportsToLine id={x.id} />}
            actions={<Actions person={x} />} />
        </div>
        <Summary person={x} />
      </header>
      <div className={s.grid}>
        <div className={s.cols}>
          <Contact person={x} />
          <JobCard person={x} />
          <DocsStatus person={x} />
        </div>
        <div className={s.main}>
          <nav className={s.views}
            aria-label={t("swPeopleRest.profileViewsAria")}
            data-profile-views="">
            {views.map((v) => (
              <a key={v.id} href={v.id === "" ? hrefOf("people", x.id)
                : hrefOf("people", x.id, v.id)}
                aria-current={v.id === view ? "page" : undefined}>
                {t(v.label)}</a>
            ))}
          </nav>
          {all && <Onion person={x} />}
          {on() && <Notes person={x} />}
          {all && <Next person={x} />}
          {(all || view === "timeline") && <History person={x} />}
          {view === "timeline" && <HistoryList personId={x.id} />}
          {pay && on("pay") && <Pay person={x} />}
          {on("leave") && <Leave person={x} />}
          {on("job") && <Reporting person={x} />}
          {on("kpis") && <Kpis person={x} />}
          {on("kpis") && <AppraisalHistory personId={x.id} />}
          {on("job") && <Employment person={x} />}
          {on("job") && <PipPanel employeeId={x.id} />}
          {on("job") && <PerfBlock person={x} />}
          {on("job") && <EmiratiProfile personId={x.id} />}
          {on("documents") && <Documents person={x} />}
          {on("job") && <RecognitionSection personId={x.id} />}
          {on("equipment") && (
            <EquipmentSection employeeId={x.id} mine={me} />)}
          {view === "requests" && <PersonRequests person={x} />}
        </div>
      </div>
      <Footnote />
    </div>
  );
}

/**
 * The cover band (Visual v2): an original composition of accent tints
 * and thin arcs (no photo, no gradient). The tinted monogram sits inside
 * the band, so nothing below the band is overlapped.
 */
function Cover(q: { person: Person }) {
  const x = q.person;
  return (
    <div className={s.cover} aria-hidden="true">
      <span className={s.arcA} />
      <span className={s.arcB} />
      <span className={s.arcC} />
      <Avatar id={x.id} name={x.name.en} size={96} className={s.face} />
    </div>
  );
}

/**
 * The person's own actions, at the end of the name row: the payslip
 * (or time off, where pay is not shown) and a "..." menu for the rest
 * (no Print: the profile has no paper layout; the payslip does).
 * Every item works in the demo; nothing opens outside it.
 */
function Actions(q: { person: Person }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const toast = useToast();
  const x = q.person;
  const month = formatMonth(data.headline().runMonth, lang);
  const pay = canSeePay(data, state, x.id) &&
    data.people.payslip(x.id) !== null;
  const copy = (): void => {
    void navigator.clipboard?.writeText(x.email).catch(() => undefined);
    toast.show(t("people.emailCopied", { email: x.email }));
  };
  return (
    <div className={s.actions}>
      {pay ? (
        <a href={hrefOf("people", x.id, "payslip")}
          className={`${b.btn} ${b.secondary} ${s.action}`}>
          {t("people.payslipShort", { month })}
        </a>
      ) : (
        <a href={hrefOf("time-off")}
          className={`${b.btn} ${b.secondary} ${s.action}`}>
          {t("people.seeTimeOff")}
        </a>
      )}
      <MoreMenu items={[
        { label: t("people.copyEmail"), onSelect: copy },
        ...(pay ? [{ label: t("people.seeTimeOff"),
          onSelect: () => navigate("time-off") }] : []),
        ...(mayStartExit(state.role, state.readOnly === true) &&
          canBeEnded(x.status) ? [{ label: t("people.endEmployment"),
          onSelect: () => navigate("people", "moves", "end", x.id) }] : []),
      ]} />
    </div>
  );
}

/** Three facts, no boxes: 13 px label over a 28 px figure. */
function Summary(q: { person: Person }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const x = q.person;
  const slip = canSeePay(data, state, x.id) ? data.people.payslip(x.id)
    : null;
  const bal = annualNow(data, state, x.id);
  const end = x.leftOn !== null && x.leftOn < data.people.asOf ? x.leftOn
    : data.people.asOf;
  const n = years(x.joinedOn, end);
  const whole = bal !== null && Number.isInteger(bal.availableDays * 2);
  const rolled = useRoll(whole ? (bal?.availableDays ?? 0) * 2 : 0);
  const month = formatMonth(data.headline().runMonth, lang);
  return (
    <div className={s.summary}>
      {slip !== null && (
        <StatTile flat icon={Wallet} tone="accent"
          label={t("people.sumNet", { month })}
          value={<Money value={slip.netFils} size="lg" />} />
      )}
      {bal !== null && (
        <StatTile flat icon={CalendarDays} tone="accent"
          label={t("people.sumLeave")}
          value={<span className="tabular">
            {whole ? daysText(rolled, t, lang)
              : dayCountText(bal.availableDays, t, lang)}
          </span>} />
      )}
      <StatTile flat icon={Clock} tone="accent"
        label={t("people.sumService")}
        value={<span className="tabular">
          {n < 1 ? t("people.serviceUnder")
            : t("people.service", { count: n })}
        </span>} />
    </div>
  );
}

/** A titled block: a card, its title row, then its list or text. */
function Section(q: { id: string; title: string; end?: ReactNode;
  children: ReactNode; container?: boolean; informational?: boolean }) {
  return (
    <Card as="section" labelledBy={q.id} pad="none"
      container={q.container} informational={q.informational}
      className={s.sectionCard}>
      <SectionHeader level={2} id={q.id} title={q.title}
        action={q.end} className={s.head} />
      {q.children}
    </Card>
  );
}

/** The left column: the work email and the Emirates ID. */
function Contact(q: { person: Person }) {
  const { t } = useLocale();
  const x = q.person;
  return (
    <Section id="contact-title" title={t("people.contact")} container>
      <dl className={s.group}>
        <Fact label={t("people.email")}>
          <span className={s.email}>{x.email}</span>
        </Fact>
        <Fact label={t("people.emiratesId")}>
          {x.emiratesIdMasked === "" ? t("people.eidNotYet")
            : <EmiratesId person={x} />}
        </Fact>
      </dl>
    </Section>
  );
}

/** The left column: department, grade and the join date. */
function JobCard(q: { person: Person }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const x = q.person;
  return (
    <Section id="job-card-title" informational
      title={t("swPeopleRest.profileViewJob")}>
      <dl className={s.group}>
        <Fact label={t("people.department")}>{x.department[lang]}</Fact>
        <Fact label={t("people.grade")}>
          <span className="tabular">
            {data.grades.of(x.id)?.text ?? x.grade}</span>
        </Fact>
        <Fact label={t("people.joined")}>{dayText(x.joinedOn, lang)}</Fact>
      </dl>
    </Section>
  );
}

const TONE: Record<Tone, KitTone> = { neutral: "neutral", ok: "positive",
  done: "positive", warn: "attention", danger: "critical", info: "info" };

/** The left column: each paper with its expiry word, else a line. */
function DocsStatus(q: { person: Person }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const docs = data.people.documentsOf(q.person.id);
  return (
    <Section id="docs-card-title" informational
      title={t("swPeopleRest.profileViewDocuments")}>
      {docs.length === 0 ? (
        <p className={p.empty}>{t("people.noDocuments")}</p>
      ) : (
        <ul className={s.group}>
          {docs.map((d) => {
            const [word, tone] = expiryWord(d, t);
            return (
              <li key={d.id} className={s.docRow}>
                <span className={s.docKind}>{d.kind[lang]}</span>
                <StatusChip tone={TONE[tone]} size="sm">{word}</StatusChip>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

function Fact(q: { label: string; children: ReactNode }) {
  return (
    <div className={s.fact}>
      <dt>{q.label}</dt>
      <dd>{q.children}</dd>
    </div>
  );
}

function Employment(q: { person: Person }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const x = q.person;
  const approver = data.people.person(x.approverId);
  const seeApprover = approver !== null && canSee(data, state, approver.id);
  return (
    <Section id="emp-title" title={t("people.employment")} container>
      <dl className={s.group}>
        <Fact label={t("people.staffNumber")}>
          <span className="tabular">{x.number}</span>
        </Fact>
        {x.probationEndsOn !== null && x.status === "probation" && (
          <Fact label={t("people.probationEnds")}>
            {dayText(x.probationEndsOn, lang)}
          </Fact>
        )}
        {x.leftOn !== null && (
          <Fact label={t("people.lastDay")}>{dayText(x.leftOn, lang)}</Fact>
        )}
        <Fact label={t("people.nationality")}>
          {countryName(x.nationality, lang)}
        </Fact>
        {canSeePay(data, state, x.id) && (
          <Fact label={t("people.iban")}>
            {x.ibanMasked === null ? t("people.ibanMissing")
              : <span dir="ltr" className="tabular">
                {lastFour(x.ibanMasked) ?? x.ibanMasked}</span>}
          </Fact>
        )}
        {detailsFor(data, state, x.id).filter((d) =>
          d.fieldId !== "name").map((d) => (
          <Fact key={d.fieldId} label={d.label}>{d.value}</Fact>))}
        {approver !== null && (
          <Fact label={t("people.requestsGoTo")}>
            <span className={s.person}>
              <Avatar id={approver.id} name={approver.name[lang]}
                size={24} />
              {seeApprover
                ? <a className={s.link}
                  href={hrefOf("people", approver.id)}>
                  {approver.name[lang]}</a>
                : approver.name[lang]}
            </span>
          </Fact>
        )}
      </dl>
    </Section>
  );
}

/**
 * The performance extras, as counts: feedback received (a link to the
 * person's feed) and competencies below the expected level. Each line
 * shows only while its switch is on; with both off nothing renders.
 */
function PerfBlock(q: { person: Person }) {
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const x = q.person;
  const feedOn = state.perfOn.feedback;
  const compOn = state.perfOn.competency;
  if (!feedOn && !compOn) return null;
  const viewer = viewerOf(state, data);
  const managerOf = lineManagerOf(data);
  const received = feedOn ? feedFor(state, x.id, viewer,
    managerOf).received.length : 0;
  const showGaps = compOn && canSeeGaps(viewer, x.id, managerOf);
  const grades = { ...state, grades: data.grades };
  const gaps = showGaps ? competencyOptions(state).filter((c) => {
    const g = gapFor(grades, x.id, c.id);
    return g !== null && g > 0;
  }).length : 0;
  return (
    <Section id="perf-title" title={PERF_W.title[lang]}>
      <ul className={s.group}>
        {feedOn && (
          <Go className={s.line} href={hrefOf("perf-feedback", "person",
            x.id)}>
            <span>{PERF_W.feedback[lang]}</span>
            <span className="tabular">{received}</span>
          </Go>
        )}
        {showGaps && (
          <li className={s.line}>
            <span>{PERF_W.gaps[lang]}</span>
            <span className="tabular">{gaps}</span>
          </li>
        )}
      </ul>
    </Section>
  );
}

function Pay(q: { person: Person }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const slip = data.people.payslip(q.person.id);
  const month = formatMonth(data.headline().runMonth, lang);
  const slipHref = hrefOf("people", q.person.id, "payslip");
  if (slip === null) {
    return (
      <Section id="pay-title" title={t("people.pay")}>
        <p className={p.empty}>{t("people.noPayslip", { month })}</p>
      </Section>
    );
  }
  return (<>
    <Section id="pay-title" title={t("people.pay")}>
      <ul className={s.group}>
        <Go className={s.line} href={slipHref}>
          <span>{t("people.gross")}</span>
          <Money value={slip.grossFils} />
        </Go>
        <Go className={s.line} href={slipHref}>
          <span>{t("people.deductions")}</span>
          <Money value={slip.deductionsFils} />
        </Go>
        <li>
          <a className={s.rowLink}
            href={hrefOf("people", q.person.id, "payslip")}>
            <span>{t("people.openPayslip", { month })}</span>
            <KitIcon icon={ChevronRight} size={16} flip />
          </a>
        </li>
      </ul>
      {slip.pension !== null && (
        <p className={s.foot}>{slip.pension.text[lang]}</p>
      )}
      {slip.held !== null && (
        <p className={s.foot}>{t("people.held")}. {slip.held}</p>
      )}
    </Section>
    <PersonBand id={q.person.id} />
  </>);
}

function Documents(q: { person: Person }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const docs = data.people.documentsOf(q.person.id);
  const own = personFor(data, state.role) === q.person.id;
  const docHref = own ? openable(seatOf(state), "me", "documents")
    : openable(seatOf(state), "people", "papers", "visas");
  return (
    <Section id="docs-title" title={t("people.documents")}>
      {docs.length === 0 ? (
        <p className={p.empty}>{t("people.noDocuments")}</p>
      ) : (
        <ul className={s.group}>
          {docs.map((d) => {
            const [word, tone] = expiryWord(d, t);
            const when = d.daysLeft >= 0
              ? t("people.inDays", { count: d.daysLeft })
              : t("people.agoDays", { count: -d.daysLeft });
            // A listed role's record opens its item page, for the seats
            // that may open it; for the others it is information only.
            const role = d.id.startsWith("reg-") && data.expiry.feed()
              .some((x) => x.id === d.id && x.kind === "regulated-role");
            const roleHref = !role ? undefined
              : state.role === "hr" || state.role === "gm" || own
                ? itemHref("regulated-role", d.id.slice(4)) : undefined;
            return (
              <Go key={d.id} className={s.item} info={role &&
                roleHref === undefined}
                href={roleHref ?? docLinkOf(data, d.id) ?? (role ? undefined
                  : docHref)}>
                <span className={s.itemMain}>
                  <span className={s.itemTitle}>{d.kind[lang]}</span>
                  <span className={s.itemSub}>
                    {t("people.expires", { date: dayText(d.expiresOn,
                      lang) })}, {when}
                  </span>
                </span>
                <StatusChip tone={TONE[tone]}>{word}</StatusChip>
              </Go>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

function Leave(q: { person: Person }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const rows = requestRows(data, state);
  const bal = annualNow(data, state, q.person.id);
  const sick = usedHalves(rows, q.person.id, "lt-sick");
  const unpaid = usedHalves(rows, q.person.id, "lt-unpaid");
  const own = personFor(data, state.role) === q.person.id;
  const warned = profileCount(data, state, q.person.id);
  const leaveHref = own && state.role !== "hr" && state.role !== "gm"
    ? openable(seatOf(state), "me", "leave")
    : openable(seatOf(state), "time-off");
  return (
    <Section id="leave-title" title={t("people.timeOff")}
      end={<a className={s.link} href={hrefOf("time-off")}>
        {t("people.seeTimeOff")}</a>}>
      <ul className={s.group}>
        {bal !== null && bal.basis === null && (
          <Go className={s.line} href={leaveHref}>
            <span>{t("timeoff.annual")}</span>
            <span className={s.lineEnd}>
              {t("people.annualOf", {
                taken: daysText(bal.takenHalves, t, lang),
                pending: daysText(bal.pendingHalves, t, lang) })}
            </span>
          </Go>
        )}
        <Go className={s.line} href={leaveHref}>
          <span>{t("people.sickUsed")}</span>
          <span className="tabular">{daysText(sick, t, lang)}</span>
        </Go>
        <Go className={s.line} href={leaveHref}>
          <span>{t("people.unpaidUsed")}</span>
          <span className="tabular">{daysText(unpaid, t, lang)}</span>
        </Go>
        {state.role !== "it" && (
          <Go className={s.line}
            href={hrefOf("absence", "person", q.person.id)}>
            <span>{t("absence.profileLine")}</span>
            <span className="tabular">{t("absence.profileCount", {
              n: state.absences.filter((r) => !r.voided &&
                r.employeeId === q.person.id).length })}</span>
          </Go>)}
        {warned !== null && (
          <Go className={s.line}
            href={hrefOf("warnings", "person", q.person.id)}>
            <span>{t("warnings.profileLine")}</span>
            <span className="tabular">{t("warnings.profileCount",
              { n: warned })}</span>
          </Go>)}
      </ul>
      {bal !== null && bal.basis !== null && (
        <p className={s.foot}>
          {bal.basis.charAt(0).toUpperCase() + bal.basis.slice(1)}.
        </p>
      )}
    </Section>
  );
}

/** Open items: an 8 px dot for severity, "Stops pay" or "Check". */
function Notes(q: { person: Person }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  // Amounts in the reasons follow "Hide amounts" and the IT view.
  const mask = useMaskText();
  // Expiring papers are said once, under Documents.
  const notes = openItemsOf(data, state, q.person.id)
    .filter((n) => n.fixKind !== "renew-document");
  const hold = state.salaryHolds.find((h) =>
    h.employeeId === q.person.id);
  if (notes.length === 0 && hold === undefined) return null;
  const fixHref = state.role === "hr"
    ? openable(seatOf(state), "pay-run", "fix") : undefined;
  return (
    <Section id="notes-title" title={t("people.notes")}>
      <ul className={s.group}>
        {hold !== undefined && (
          <Go className={s.item} href={hrefOf("pay-run", "holds")}>
            <span className={s.itemMain}>
              <span className={s.itemTitle}>{t("payfx.holdFlag")}</span>
              <span className={s.itemSub}>
                {t("payfx.holdWhy", { reason: hold.reason })}</span>
            </span>
            <StatusChip tone="critical">{t("people.stopsPay")}</StatusChip>
          </Go>
        )}
        {notes.map((n) => {
          const sev = severityOf(data, n);
          return (
            <Go key={n.id} className={s.item} href={fixHref}>
              <span className={s.itemMain}>
                <span className={s.itemTitle}>{n.title[lang]}</span>
                <span className={s.itemSub}>{mask(plainOnly(n.reason[lang]))}
                </span>
              </span>
              <StatusChip tone={sev === "stops-pay" ? "critical"
                : "attention"}>
                {sev === "stops-pay" ? t("people.stopsPay")
                  : t("people.check")}
              </StatusChip>
            </Go>
          );
        })}
      </ul>
    </Section>
  );
}

/**
 * The one next action for this person, for the person looking: bank
 * details that stop pay (HR), an open check (HR), a paper to renew (HR
 * and the GM), else the payslip, else time off. Always a working link.
 */
function Next(q: { person: Person }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const x = q.person;
  const hrGm = state.role === "hr" || state.role === "gm";
  const items = openItemsOf(data, state, x.id)
    .filter((n) => n.fixKind !== "renew-document");
  const stops = items.find((n) => severityOf(data, n) === "stops-pay");
  const doc = data.people.documentsOf(x.id)
    .find((d) => d.state !== "valid");
  const month = formatMonth(data.headline().runMonth, lang);
  const slip = canSeePay(data, state, x.id) ? data.people.payslip(x.id)
    : null;
  const pick: { title: string; text: string; href: string; go: string } =
    stops !== undefined && state.role === "hr" ? {
      title: stops.title[lang], text: stops.suggestedFix[lang],
      href: hrefOf("pay-run", "fix"), go: t("people.nextFix") }
      : items[0] !== undefined && state.role === "hr" ? {
        title: items[0].title[lang], text: items[0].suggestedFix[lang],
        href: hrefOf("pay-run", "fix"), go: t("people.nextFix") }
        : doc !== undefined && hrGm ? {
          title: t("people.nextRenew", { kind: doc.kind[lang] }),
          text: t("people.expires", { date: dayText(doc.expiresOn,
            lang) }),
          href: hrefOf("people", "papers", "visas"),
          go: t("people.nextPapers") }
          : slip !== null ? {
            title: t("people.nextSlip", { month }),
            text: t("people.nextSlipText"),
            href: hrefOf("people", x.id, "payslip"),
            go: t("people.openPayslip", { month }) }
            : { title: t("people.timeOff"), text: t("people.nextLeaveText"),
              href: hrefOf("time-off"), go: t("people.seeTimeOff") };
  return (
    <Card as="section" labelledBy="next-title" pad="none" container>
      <SectionHeader level={2} id="next-title" title={t("people.next")}
        className={s.head} />
      <div className={s.nextBody}>
        <p className={s.nextTitle}>{pick.title}</p>
        <p className={s.nextText}>{pick.text}</p>
        <a href={pick.href}
          className={`${b.btn} ${b.secondary} ${s.nextGo}`}>
          {pick.go}
        </a>
      </div>
    </Card>
  );
}

interface Event { date: string; text: string; href?: string;
  icon: LucideIcon; tone: KitTone }

/** What happened, newest first, from the records the demo holds. */
function History(q: { person: Person }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const x = q.person;
  const asOf = data.people.asOf;
  const types = data.people.leaveTypes();
  const word: Record<string, MessageKey> = { waiting: "people.hWaiting",
    booked: "timeoff.booked", declined: "timeoff.declined",
    withdrawn: "timeoff.withdrawn" };
  const ev: Event[] = [];
  if (canSeePay(data, state, x.id) && data.people.payslip(x.id) !== null) {
    ev.push({ date: asOf, text: t("people.hSlip", {
      month: formatMonth(data.headline().runMonth, lang) }),
    href: hrefOf("people", x.id, "payslip"), icon: FileText, tone: "info" });
  }
  if (state.ibans[x.id] !== undefined && canSeePay(data, state, x.id)) {
    // Bank details live on My profile (own) or with the pay run's fixes.
    const bank = personFor(data, state.role) === x.id
      ? openable(state.role, "me", "profile")
      : openable(state.role, "pay-run", "fix");
    ev.push({ date: asOf, text: t("people.hIban"), icon: Landmark,
      tone: "info", ...(bank === undefined ? {} : { href: bank }) });
  }
  const own = personFor(data, state.role) === x.id;
  const leaveHref = own && state.role !== "hr" && state.role !== "gm"
    ? openable(seatOf(state), "me", "leave")
    : openable(seatOf(state), "time-off");
  for (const r of requestRows(data, state)) {
    if (r.employeeId !== x.id) continue;
    const type = types.find((y) => y.id === r.leaveTypeId)?.name[lang]
      ?? "";
    const w = word[r.state];
    ev.push({ date: r.startDate, text: t("people.hLeave", { type,
      state: w === undefined ? r.state : t(w) }), icon: CalendarDays,
    tone: "accent",
    ...(leaveHref === undefined ? {} : { href: leaveHref }) });
  }
  if (x.probationEndsOn !== null && x.probationEndsOn <= asOf) {
    const href = openable(state.role, "people", "growth", "probation");
    ev.push({ date: x.probationEndsOn, text: t("people.hProbation"),
      icon: ListChecks, tone: "accent",
      ...(href === undefined ? {} : { href }) });
  }
  if (x.leftOn !== null) {
    const href = openable(state.role, "people", "moves", "leavers");
    ev.push({ date: x.leftOn, text: t("people.lastDay"), icon: LogOut,
      tone: "neutral", ...(href === undefined ? {} : { href }) });
  }
  const joined = openable(state.role, "people", "moves", "joiners");
  ev.push({ date: x.joinedOn, text: t("people.hJoined", {
    role: x.role[lang] }), icon: UserPlus, tone: "positive",
  ...(joined === undefined ? {} : { href: joined }) });
  ev.sort((a, c) => (a.date < c.date ? 1 : a.date > c.date ? -1 : 0));
  return (
    <Card as="section" labelledBy="hist-title" pad="none" container>
      <SectionHeader level={2} id="hist-title" title={t("people.history")}
        className={s.head} />
      <div className={s.body}>
        <Timeline label={t("people.history")} dense items={ev.slice(0, 6)
          .map((e, i) => ({ id: `${e.date}-${String(i)}`,
            date: dayText(e.date, lang), title: e.text, icon: e.icon,
            tone: e.tone, ...(e.href === undefined ? {} : { href: e.href }),
            informational: e.href === undefined }))}
        />
      </div>
    </Card>
  );
}
