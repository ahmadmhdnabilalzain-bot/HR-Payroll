import { OpsRenewals } from "../../intel/ops/Overlays";
import { seatOf } from "../../nav/seats";
import { useDemo } from "../../demo/state";
import { isDocKind } from "../../docs/kinds";
import { OpenDocument } from "../../docs/OpenDocument";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import {
  FilterList,
  PageFoot,
  PageHead,
  StatusPill,
  type StatusTone,
} from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { dayText } from "../words";
import {
  expiryCounts,
  expiryFor,
  hrHandling,
  inTab,
  isHr,
  seesAll,
  itemHref,
  renewalDraft,
  TABS,
  type ExpiryView,
} from "./model";
import s from "./expiry.module.css";
import { hrefOf } from "../../demo/route";
import { ShareWithPro, WithProLine } from "../../pro/ShareWithPro";
import { Card } from "../../ui/kit";
import {
  CalendarCheck, CalendarDays, Clock, OctagonAlert, TriangleAlert,
} from "../../ui/kit/icons";
import { CountTiles, type CountItem } from "./CountTiles";

const TONE: Record<string, StatusTone> = { expired: "stop", "30": "warn",
  "60": "neutral", "90": "neutral", later: "done" };

/** The bucket as a dot and a word ("Expired", "Within 30 days"). */
export function BucketPill(p: { row: ExpiryView }) {
  return <StatusPill tone={TONE[p.row.bucket] ?? "neutral"}>
    {p.row.display.bucket}</StatusPill>;
}

/** The fictional file name an upload stands for (no bytes). */
export const uploadName = (r: ExpiryView): string =>
  `renewed-${r.kind}.pdf`;

/** "Start renewal" and "Upload renewal": one hook for list and record. */
export function useExpiryActions() {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const start = (r: ExpiryView): void => {
    const draft = renewalDraft(data, state, r);
    dispatch({ type: "expiry-renew", draft });
    const assignee = data.employee(draft.assigneeId).name.en;
    toast.show(r.employeeId === null
      ? t("swPeopleRest.expRenewStarted", { assignee })
      : t("swPeopleRest.expRenewStartedHolder", { assignee,
        holder: r.holderName }),
    () => dispatch({ type: "expiry-unrenew", rowId: r.id }));
  };
  const upload = (r: ExpiryView): void => {
    dispatch({ type: "expiry-upload", upload: { rowId: r.id, by: me,
      role: state.role, on: data.expiry.asOf, fileName: uploadName(r) } });
    toast.show(t("swPeopleRest.expRenewUploaded"),
      () => dispatch({ type: "expiry-unupload", rowId: r.id }));
  };
  return { start, upload, me };
}

/** The paper's name, as the link that opens it. */
const kindName = (r: ExpiryView) => isDocKind(r.kind)
  ? <OpenDocument kind={r.kind} subject={r.id} field="expiry">
    {r.display.kind}</OpenDocument> : r.display.kind;

/** Open the paper itself, at its end date (every row, every role). */
function OpenPaper(p: { row: ExpiryView }) {
  const { t } = useLocale();
  return isDocKind(p.row.kind) ? <OpenDocument kind={p.row.kind}
    subject={p.row.id} field="expiry"
      variant="button">{t("swPeopleRest.expOpen")}</OpenDocument> : null;
}

/** The one action a row offers the viewer. */
export function RowAction(p: { row: ExpiryView }) {
  const { t } = useLocale();
  const { state } = useDemo();
  const a = useExpiryActions();
  const r = p.row;
  if (isHr(seatOf(state))) {
    const first = r.renewalCase !== null
      ? <a className={`${b.btn} ${b.secondary}`} href={hrefOf("people",
        "papers", "visas", r.renewalCase)}>{t("swPeopleRest.expOpenCase")}</a>
      : r.renewal !== null ? <span className={s.meta}>{t(
        "swPeopleRest.expRenewalStarted")}</span>
        : <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => a.start(r)}>{t(
            "swPeopleRest.expStartRenewal")}</button>;
    return <span className={s.row}>{first}<ShareWithPro row={r} /></span>;
  }
  if (r.employeeId !== a.me) return null;
  if (r.upload !== null) {
    return <span className={s.chip}>{r.upload.fileName}</span>;
  }
  return (
    <span className={s.row}>
      {r.renewal !== null && <span className={s.meta}>{t(
        "swPeopleRest.expHrStartedRenewal")}</span>}
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => a.upload(r)}>{t(
          "swPeopleRest.expUploadRenewal")}</button>
    </span>
  );
}

/**
 * Documents expiring (`#/people/papers/expiring`): the one expiry feed,
 * tabs by kind, Expired / 30 / 60 / 90 days. HR works it; the GM sees
 * one line; anyone else sees their own papers with "Upload renewal".
 */
export function Expiring() {
  const { data, state } = useDemo();
  const { lang, t } = useLocale();
  if (state.role === "gm") return <GmLine />;
  const hr = seesAll(seatOf(state));
  const all = expiryFor(data, state);
  const rows = hr ? all.filter((r) => r.bucket !== "later") : all;
  const later = all.length - rows.length;
  const c = expiryCounts(data);
  return (
    <>
    <Card pad="sm">
      <FilterList title={t(hr ? "swPeopleRest.expTitleHr"
          : "swPeopleRest.expTitleMine")}
        lede={t(hr ? "swPeopleRest.expLedeHr" : "swPeopleRest.expLedeMine")}
        rows={rows} rowKey={(r) => r.id}
        searchText={(r) => `${r.holderName} ${r.display.kind}`}
        searchPlaceholder={t("swPeopleRest.expSearch")}
        segments={TABS.filter((tab) => hr || (tab.id !== "licences" &&
          tab.id !== "vehicles")).map((tab) =>
          ({ id: tab.id, label: tab.label, match: (r: ExpiryView) =>
            inTab(tab.id, r) }))}
        meta={hr ? <Counts expired={c.byBucket.expired}
          d30={c.byBucket["30"]} d60={c.byBucket["60"]}
          d90={c.byBucket["90"]} later={later} /> : undefined}
        rowHref={(r) => itemHref("expiry", r.id)}
        avatar={(r) => r.employeeId === null ? undefined
          : { id: r.employeeId, name: r.holderName }}
        columns={[
          { key: "who", label: t(hr ? "swPeopleRest.expColHolder"
            : "swPeopleRest.expColPaper"), render: (r) => hr
            ? <span>{r.holderName}<span className={s.meta}>
              {" "}· {kindName(r)}</span></span> : kindName(r) },
          { key: "on", label: t("swPeopleRest.expColEnds"), render: (r) => (
            <span>{dayText(r.expiresOn, lang)}<span className={s.meta}>
              {" "}· {r.display.when}</span></span>) },
          { key: "b", label: t("swPeopleRest.expColStatus"), render: (r) => (
            <span><BucketPill row={r} />{isHr(seatOf(state)) &&
              <WithProLine row={r} />}</span>) },
        ]}
        rowActions={(r) => <><OpenPaper row={r} />
          <RowAction row={r} /></>}
        empty={t(hr ? "swPeopleRest.expEmptyHr"
          : "swPeopleRest.expEmptyMine")} />
    </Card>
    <OpsRenewals />
    </>
  );
}

/** Expired / 30 / 60 / 90 days: the feed's counts, one tile each. */
function Counts(p: { expired: number; d30: number; d60: number;
  d90: number; later: number }) {
  const { t } = useLocale();
  const items: CountItem[] = [
    { label: t("swPeopleRest.expExpired"), value: p.expired,
      icon: OctagonAlert, tone: "critical" },
    { label: t("swPeopleRest.exp30"), value: p.d30,
      icon: TriangleAlert, tone: "attention" },
    { label: t("swPeopleRest.exp60"), value: p.d60,
      icon: CalendarDays, tone: "info" },
    { label: t("swPeopleRest.exp90"), value: p.d90,
      icon: CalendarCheck, tone: "accent" },
  ];
  if (p.later > 0) {
    items.push({ label: t("swPeopleRest.expLater"), value: p.later,
      icon: Clock, tone: "neutral" });
  }
  return <CountTiles label={t("swPeopleRest.expCountsAria")} items={items} />;
}

/** The GM is not bothered with each paper: one line, HR handles it. */
function GmLine() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const n = hrHandling(data, state);
  return (
    <div className={s.frame}>
      <PageHead title={t("swPeopleRest.expTitleHr")}
        lede={t("swPeopleRest.expGmLede")} />
      <p className={s.line}>{t("swPeopleRest.expHrHandling")}{" "}
        <strong>{n}</strong></p>
      <PageFoot />
    </div>
  );
}
