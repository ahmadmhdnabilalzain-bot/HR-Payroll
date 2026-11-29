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
function nextOf(r: ExpiryView, hr: boolean): string {
  if (r.upload !== null) return "HR checks the renewed paper and " +
    "updates the end date.";
  if (r.renewalCase !== null) return "The renewal case is open: follow " +
    "its steps.";
  if (r.renewal !== null) return "HR collects the papers and books " +
    "the renewal.";
  if (r.bucket === "later") return "Nothing to do yet.";
  return hr ? "Start the renewal: it puts a task on the HR list and " +
    "tells the holder." : "Upload the renewed paper when you have it.";
}

/** One paper: its end date, what was done and what happens next. */
export function ExpiryRecord(p: { id: string }) {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const a = useExpiryActions();
  const hr = isHr(seatOf(state));
  const r = expiryFor(data, state).find((x) => x.id === p.id);
  if (r === undefined || state.role === "gm") {
    return <NotFound what="paper" back="Documents expiring" href={LIST} />;
  }
  const when = (iso: string) => dayText(iso, lang);
  const name = (id: string) => data.employee(id).name[lang];
  const history = [
    ...(r.renewal === null ? [] : [{ when: when(r.renewal.on),
      what: `Renewal started by ${name(r.renewal.by)}; task for ` +
        `${name(r.renewal.assigneeId)}, due ${when(r.renewal.dueDate)}` }]),
    ...(r.upload === null ? [] : [{ when: when(r.upload.on),
      what: `Renewal uploaded by ${name(r.upload.by)}` }]),
  ];
  // The PRO desk: shared and closed are on the paper's own history.
  const pro = caseViews(data, state).filter((c) => c.case.rowId === r.id);
  history.push(...pro.flatMap((c) => c.history.filter((h) =>
    /^(Shared with|HR closed)/.test(h.what))));
  const mine = r.employeeId === a.me;
  const action = hr && r.renewal === null && r.renewalCase === null &&
    r.bucket !== "later" ? (
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => a.start(r)}>Start renewal</button>)
    : !hr && mine && r.upload === null ? (
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => a.upload(r)}>Upload renewal</button>)
      : undefined;
  return (
    <RecordTabs title={r.display.kind}
      lede={r.holderName}
      back={{ label: hr ? "Documents expiring" : "My papers", href: LIST }}
      avatar={r.employeeId === null ? undefined
        : { id: r.employeeId, name: r.holderName }}
      status={{ word: r.display.bucket, tone: TONE[r.bucket] ?? "neutral" }}
      stats={[{ label: "Ends", value: when(r.expiresOn) },
        { label: "Days left", value: r.display.when }]}
      next={nextOf(r, hr)}
      {...(action === undefined && !hr ? {} : { actions:
        <>{action}{hr && <ShareWithPro row={r} />}</> })}
      history={history}
      tabs={[{ id: "details", label: "Details", render: () => (
        <KeyValues items={[
          { label: "Paper", value: r.display.kind },
          { label: "Number", value: r.numberMasked },
          { label: "Holder", value: r.employeeId === null ? r.holderName
            : <a className={s.meta} href={hrefOf("people",
              r.employeeId)}>{r.holderName}</a> },
          { label: "File", value: r.upload === null ? "None yet"
            : <span className={s.chip}>{uploadName(r)}</span> },
          { label: "Paper", value: isDocKind(r.kind)
            ? <OpenDocument kind={r.kind} subject={r.id} field="expiry">
              Open the paper</OpenDocument> : "Not on file" },
          { label: "Note", value: data.expiry.note },
          ...(hr && pro.some((c) => !c.closed) ? [{ label: "With PRO",
            value: <WithProLine row={r} /> }] : []),
        ]} />) }]} />
  );
}
