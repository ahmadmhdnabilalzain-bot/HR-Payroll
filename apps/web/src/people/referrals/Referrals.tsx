import { Explainable } from "../../components/explain";
import { DRAFT_LABEL, NEXT_RUN_TEXT, REFERRAL_TERMS, type ReferralRow }
  from "../../demo/data/referrals";
import { markedIds } from "../../demo/referral-state";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { actorOf } from "../../setup/rules/actor";
import b from "../../ui/button.module.css";
import { useMaskText } from "../../ui/mask";
import { Money } from "../../ui/Money";
import { Avatar, StatTile, StatusChip } from "../../ui/kit";
import { Clock, HandCoins, Wallet } from "../../ui/kit/icons";
import type { KitTone } from "../../ui/kit/tone";
import { FilterList, type StatusTone } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { outstandingExplain } from "./explain";
import { useReferrals } from "./load";
import s from "./referrals.module.css";

const TONE: Record<ReferralRow["stage"], StatusTone> = {
  payable: "ok", probation: "neutral", open: "neutral", closed: "neutral" };
const KIT: Record<StatusTone, KitTone> = { ok: "positive", done: "positive",
  warn: "attention", stop: "critical", neutral: "neutral" };

/** P22: bonuses and fees owed for hires, and where each one stands. */
export function Referrals() {
  const { rows, summary } = useReferrals();
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const toast = useToast();
  const mask = useMaskText();
  const actor = actorOf(data, state);
  const marked = markedIds(state);
  const sum = summary(marked);
  const label = (r: ReferralRow): string =>
    `${r.candidateName}, ${r.kindText.toLowerCase()}`;
  const mark = (r: ReferralRow): void => {
    dispatch({ type: "ref-mark", mark: { rowId: r.id, label: label(r),
      by: actor.who, role: state.role, on: actor.on } });
    toast.show(t("swPeopleRest.refMarkedToast",
      { label: label(r), run: NEXT_RUN_TEXT }),
    () => dispatch({ type: "ref-unmark", rowId: r.id, label: label(r) }));
  };
  const unmark = (r: ReferralRow): void => {
    dispatch({ type: "ref-unmark", rowId: r.id, label: label(r) });
    toast.show(t("swPeopleRest.refUnmarkToast", { label: label(r) }));
  };
  const markOf = (id: string) => state.referralMarks
    .find((m) => m.rowId === id);
  const word = (r: ReferralRow): { tone: StatusTone; text: string;
    sub: string } => {
    const m = markOf(r.id);
    if (m !== undefined) {
      return { tone: "done", text: t("swPeopleRest.refMarkedPayable"),
        sub: t("swPeopleRest.refMarkedSub", { by: m.by,
          date: formatDate(m.on, lang), run: NEXT_RUN_TEXT }) };
    }
    const sub = r.stage === "probation" && r.payableFrom !== null
      ? t("swPeopleRest.refSubProbation", { date: r.payableFrom.display,
        days: r.daysToPayable ?? 0 })
      : r.stage === "open" && r.payableFrom !== null
        ? t("swPeopleRest.refSubOpen", { date: r.payableFrom.display })
        : r.stage === "payable" ? t("swPeopleRest.refSubDone") : "";
    return { tone: TONE[r.stage], text: r.stageText, sub };
  };

  return (
    <FilterList title={t("swPeopleRest.refTitle")}
      lede={t("swPeopleRest.refLede", { draft: DRAFT_LABEL })}
      crumbs={[{ label: t("swPeopleRest.refCrumbPeople"), href: "#/people" }]}
      meta={(
        <div className={s.meta}>
          <div className={s.totals} role="group"
            aria-label={t("swPeopleRest.refTotalsAria")}>
            <StatTile icon={HandCoins}
              label={t("swPeopleRest.refOutstanding")}
              value={<Explainable explanation={outstandingExplain(rows)}>
                <Money value={sum.outstanding} size="md" tween={false} />
              </Explainable>} />
            <StatTile flat icon={Wallet} tone="positive"
              label={t("swPeopleRest.refMarkedPayable")}
              value={<Money value={sum.marked} size="md" tween={false} />} />
            <StatTile flat icon={Clock} tone="info"
              label={t("swPeopleRest.refNotYetPayable")}
              value={<Money value={sum.notYet} size="md" tween={false} />} />
          </div>
          <p className={s.terms}>{mask(REFERRAL_TERMS)}</p>
        </div>
      )}
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${r.candidateName} ${r.sourceName} ` +
        `${r.roleText} ${r.kindText}`}
      segments={[
        { id: "all", label: t("swPeopleRest.govAll"), match: () => true },
        { id: "payable", label: t("swPeopleRest.refSegPayable"),
          match: (r) => r.stage === "payable" },
        { id: "probation", label: t("swPeopleRest.refSegIn90"),
          match: (r) => r.stage === "probation" },
        { id: "open", label: t("swPeopleRest.refSegNotHired"),
          match: (r) => r.stage === "open" },
        { id: "closed", label: t("swPeopleRest.govClosed"),
          match: (r) => r.stage === "closed" },
      ]}
      columns={[
        { key: "n", label: t("swPeopleRest.waitColPerson"), render: (r) => (
          <span className={s.who}>
            <Avatar id={r.id} name={r.candidateName} size={32} />
            <span className={s.person}>
              <span>{r.candidateName}</span>
              <small>{r.roleText}</small>
            </span>
          </span>) },
        { key: "k", label: t("swPeopleRest.waitColType"), render: (r) => (
          <span className={s.person}>
            <span>{r.kindText}</span>
            <small>{r.sourceName}</small>
          </span>) },
        { key: "s", label: t("swPeopleRest.expColStatus"), render: (r) => {
          const w = word(r);
          return (
            <span className={s.person}>
              <StatusChip tone={KIT[w.tone]}>{w.text}</StatusChip>
              {w.sub !== "" && <small>{w.sub}</small>}
            </span>);
        } },
        { key: "a", label: t("swPeopleRest.refColAmount"), end: true,
          render: (r) => (
          <Money value={r.amount} size="sm" tween={false} />) },
      ]}
      rowActions={(r) => {
        const m = markOf(r.id);
        if (m !== undefined) {
          return (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => unmark(r)}>{t(
                "swPeopleRest.refTakeBack")}</button>);
        }
        return r.stage === "payable" ? (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => mark(r)}>{t(
              "swPeopleRest.refMarkPayable")}</button>) : null;
      }}
      empty={t("swPeopleRest.refEmpty")} />
  );
}
