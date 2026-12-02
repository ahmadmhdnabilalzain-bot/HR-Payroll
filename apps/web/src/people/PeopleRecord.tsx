import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import {
  annualNow,
  canSeePay,
  personFor,
  requestRows,
} from "../demo/time-off";
import { benEnabled } from "../benefits/switch";
import { PersonBenefits } from "../benefits/PersonBenefits";
import { useBenWords } from "../benefits/words";
import { formatDayMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { AskField } from "../shell/AskField";
import { GradeChip } from "../ui/GradeChip";
import { Card, StatTile } from "../ui/kit";
import { Icon } from "../ui/Icon";
import { Money } from "../ui/Money";
import { Kbd } from "../ui/Row";
import { PageHeader } from "../ui/templates/PageHeader";
import b from "../ui/button.module.css";
import { attentionIds } from "./attention";
import { dayCountText } from "./words";
import s from "./PeopleWorkspace.module.css";

export type RecordTab = "overview" | "pay" | "time" | "documents" |
  "benefits";
const TABS: RecordTab[] = ["overview", "pay", "time", "documents",
  "benefits"];

/**
 * The chosen person's record beside the list: name and state, the
 * four facts, then Overview, Pay, Time and Documents. The page header
 * carries no breadcrumb: the list beside it already says People.
 */
export function PeopleRecord(p: { id: string; tab: RecordTab;
  onTab(t: RecordTab): void; onHistory(): void }) {
  const { lang, t } = useLocale();
  const w = useBenWords();
  const { data, state } = useDemo();
  const x = data.people.person(p.id);
  if (x === null) return null;
  const pay = canSeePay(data, state, x.id);
  // Benefits show money, so the tab needs the switch and the right to
  // see pay; only HR and the General manager may change them.
  const benTab = benEnabled(state) && pay;
  const canEdit = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  const slip = pay ? data.people.payslip(x.id) : null;
  const balance = annualNow(data, state, x.id);
  const mine = requestRows(data, state).filter((r) => r.employeeId === x.id);
  const docs = data.documents().filter((d) => d.employeeId === x.id);
  const me = personFor(data, state.role) === x.id;
  const tabs = TABS.filter((v) => (v !== "pay" || pay) &&
    (v !== "benefits" || benTab));
  const needs = attentionIds(data, state).has(x.id);
  return (
    <>
      <PageHeader crumbs={[]} title={x.name[lang]}
        {...(needs ? { state: { word: t("people.segAttentionShort"),
          tone: "warning" as const } } : {})}
        actions={<>
          <button type="button" className={`${b.btn} ${b.icon}`}
            aria-label={t("people.wsHistory")} title={t("people.wsHistory")}
            aria-keyshortcuts="H" onClick={p.onHistory}>
            <Icon name="undo" size={20} />
          </button>
          <a className={`${b.btn} ${b.primary}`}
            href={hrefOf("people", x.id)}>{t("people.wsOpen")}</a>
        </>} />
      <p className={s.lede}>
        {x.role[lang]}, {x.department[lang]}
        <GradeChip id={x.id} />
      </p>
      <div className={s.facts}>
        <StatTile flat label={t("people.wsJoined")}
          value={<>{formatDayMonth(x.joinedOn, lang)} {x.joinedOn.slice(0, 4)}
          </>} />
        <StatTile flat label={t("people.wsLeave")}
          value={balance === null ? t("timeoff.notJoined")
            : dayCountText(balance.availableDays, t, lang)} />
        {slip !== null && slip !== undefined && (
          <StatTile flat label={t("people.wsNextPay")}
            value={<Money value={slip.netFils} size="md" />} />
        )}
      </div>
      <div role="tablist" aria-label={t("people.wsRecord")}
        className={s.tabs}>
        {tabs.map((v) => (
          <button key={v} type="button" role="tab" aria-selected={p.tab === v}
            className={s.tab} onClick={() => p.onTab(v)}>
            {v === "benefits" ? w("tabBenefits") : t(`people.wsTab_${v}`)}
          </button>
        ))}
      </div>
      <div role="tabpanel" className={s.panel}>
        <Card container pad="md">
          <Panel tab={p.tab} id={x.id} />
          {p.tab === "benefits" && benTab && (
            <PersonBenefits id={x.id} canEdit={canEdit} />
          )}
          {p.tab === "time" && <Plain items={mine.map((r) => ({ id: r.id,
            text: `${formatDayMonth(r.startDate, lang)} – ` +
              `${formatDayMonth(r.endDate, lang)}, ${r.state}` }))}
          none={t("timeoff.requestsEmpty")} />}
          {p.tab === "documents" && <Plain items={docs.map((d) => ({
            id: d.id, text: `${d.kind[lang]}: ` +
              `${formatDayMonth(d.expiresOn, lang)} ${d.expiresOn.slice(0, 4)}`,
          }))} none={t("people.wsNoDocs")} />}
        </Card>
      </div>
      <p className={s.hint}>
        <Kbd>H</Kbd> {t("people.wsHistoryHint")}
      </p>
      {!me && <AskField />}
    </>
  );
}

/** Overview and Pay: label and value rows. */
function Panel(p: { tab: RecordTab; id: string }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const x = data.people.person(p.id);
  if (x === null) return null;
  if (p.tab === "overview") {
    return (
      <dl className={s.rowsList}>
        <div><dt>{t("people.wsEmail")}</dt><dd>{x.email}</dd></div>
        <div><dt>{t("people.wsBranch")}</dt><dd>{x.branch[lang]}</dd></div>
        <div><dt>{t("people.wsNumber")}</dt>
          <dd className="tabular">{x.number}</dd></div>
      </dl>
    );
  }
  const slip = p.tab === "pay" && canSeePay(data, state, x.id)
    ? data.people.payslip(x.id) : null;
  if (slip === null || slip === undefined) return null;
  return (
    <dl className={s.rowsList}>
      {slip.lines.filter((l) => l.group === "earning").map((l) => (
        <div key={l.traceId}><dt>{l.engineLabel}</dt>
          <dd><Money value={l.amountFils} size="md" /></dd></div>
      ))}
      <div className={s.sum}><dt>{t("people.wsNet")}</dt>
        <dd><Money value={slip.netFils} size="md" /></dd></div>
    </dl>
  );
}

function Plain(p: { items: { id: string; text: string }[]; none: string }) {
  return (
    <ul className={s.plain}>
      {p.items.length === 0 ? <li>{p.none}</li>
        : p.items.map((i) => <li key={i.id}>{i.text}</li>)}
    </ul>
  );
}
