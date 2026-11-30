import type { T } from "../../i18n/t";
import { seatOf } from "../../nav/seats";
import { hrefOf } from "../../demo/route";
import { caseViews } from "../../pro/model";
import { ShareWithPro, WithProLine } from "../../pro/ShareWithPro";
import { useDemo } from "../../demo/state";
import { isDocKind } from "../../docs/kinds";
import { OpenDocument } from "../../docs/OpenDocument";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { KeyValues, RecordTabs, type StatusTone } from "../../ui/templates";
import { NotFound } from "../papers/Outside";
import { dayText } from "../words";
import { uploadName, useExpiryActions } from "./Expiring";
import s from "./expiry.module.css";
import { expiryFor, isHr, type ExpiryView } from "./model";

const LIST = hrefOf("people", "papers", "expiring");
const TONE: Record<string, StatusTone> = { expired: "stop", "30": "warn",
  "60": "neutral", "90": "neutral", later: "done" };

/** What happens next, in one sentence. */
function nextOf(r: ExpiryView, hr: boolean, t: T): string {
  if (r.upload !== null) return t("swPeopleRest.expNextUploaded");
  if (r.renewalCase !== null) return t("swPeopleRest.expNextCase");
  if (r.renewal !== null) return t("swPeopleRest.expNextRenewal");
  if (r.bucket === "later") return t("swPeopleRest.expNextNothing");
  return t(hr ? "swPeopleRest.expNextHr" : "swPeopleRest.expNextHolder");
}

/** One paper: its end date, what was done and what happens next. */
export function ExpiryRecord(p: { id: string }) {
  const { data, state } = useDemo();
  const { lang, t } = useLocale();
  const a = useExpiryActions();
  const hr = isHr(seatOf(state));
  const r = expiryFor(data, state).find((x) => x.id === p.id);
  if (r === undefined || state.role === "gm") {
    return <NotFound what="paper" back={t("swPeopleRest.expTitleHr")}
      href={LIST} />;
  }
  const when = (iso: string) => dayText(iso, lang);
  const name = (id: string) => data.employee(id).name[lang];
  const history = [
    ...(r.renewal === null ? [] : [{ when: when(r.renewal.on),
      what: t("swPeopleRest.expHistStarted", { by: name(r.renewal.by),
        assignee: name(r.renewal.assigneeId),
        date: when(r.renewal.dueDate) }) }]),
    ...(r.upload === null ? [] : [{ when: when(r.upload.on),
      what: t("swPeopleRest.expHistUploaded",
        { by: name(r.upload.by) }) }]),
  ];
  // The PRO desk: shared and closed are on the paper's own history.
  const pro = caseViews(data, state).filter((c) => c.case.rowId === r.id);
  history.push(...pro.flatMap((c) => c.history.filter((h) =>
    /^(Shared with|HR closed)/.test(h.what))));
  const mine = r.employeeId === a.me;
  const action = hr && r.renewal === null && r.renewalCase === null &&
    r.bucket !== "later" ? (
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => a.start(r)}>{t("swPeopleRest.expStartRenewal")}</button>)
    : !hr && mine && r.upload === null ? (
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => a.upload(r)}>{t(
          "swPeopleRest.expUploadRenewal")}</button>)
      : undefined;
  return (
    <RecordTabs title={r.display.kind}
      lede={r.holderName}
      back={{ label: t(hr ? "swPeopleRest.expTitleHr"
        : "swPeopleRest.expTitleMine"), href: LIST }}
      avatar={r.employeeId === null ? undefined
        : { id: r.employeeId, name: r.holderName }}
      status={{ word: r.display.bucket, tone: TONE[r.bucket] ?? "neutral" }}
      stats={[{ label: t("swPeopleRest.expColEnds"),
        value: when(r.expiresOn) },
        { label: t("swPeopleRest.expRecDaysLeft"),
          value: r.display.when }]}
      next={nextOf(r, hr, t)}
      {...(action === undefined && !hr ? {} : { actions:
        <>{action}{hr && <ShareWithPro row={r} />}</> })}
      history={history}
      tabs={[{ id: "details", label: t("swPeopleRest.expRecDetails"),
        render: () => (
        <KeyValues items={[
          { label: t("swPeopleRest.expColPaper"), value: r.display.kind },
          { label: t("swPeopleRest.expRecNumber"), value: r.numberMasked },
          { label: t("swPeopleRest.expColHolder"),
            value: r.employeeId === null ? r.holderName
            : <a className={s.meta} href={hrefOf("people",
              r.employeeId)}>{r.holderName}</a> },
          { label: t("swPeopleRest.expRecFile"),
            value: r.upload === null ? t("swPeopleRest.expRecNone")
            : <span className={s.chip}>{uploadName(r)}</span> },
          { label: t("swPeopleRest.expColPaper"), value: isDocKind(r.kind)
            ? <OpenDocument kind={r.kind} subject={r.id} field="expiry">
              {t("swPeopleRest.expRecOpenPaper")}</OpenDocument>
            : t("swPeopleRest.expRecNotOnFile") },
          { label: t("swPeopleRest.expRecNote"), value: data.expiry.note },
          ...(hr && pro.some((c) => !c.closed) ? [{ label: t(
            "swPeopleRest.expRecWithPro"),
            value: <WithProLine row={r} /> }] : []),
        ]} />) }]} />
  );
}
