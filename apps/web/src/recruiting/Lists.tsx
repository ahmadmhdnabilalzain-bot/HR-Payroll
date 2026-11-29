import type { Fils } from "@payroll/engine";
import { useDemo, type DemoState } from "../demo/state";
import type { DemoData } from "../demo/data/types";
import type { PdfDoc } from "../pdf";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { Money } from "../ui/Money";
import { FilterList, StatusPill, type StatusTone } from "../ui/templates";
import { rightsFor } from "./access";
import { candViews, intViews, isClosed, nameOf, postOf } from "./log";
import { offerViews, OFFER_WORD, type OfferState } from "./offers";
import { reqViews, type ReqView } from "./reqs";
import { hubHref } from "./nav";

const IV_WORD = { booked: "Booked", held: "Waiting for scorecards",
  done: "Done", cancelled: "Cancelled" } as const;

/** The viewer's own rows of a list as a document (CSV, Excel, PDF). */
const doc = (title: string, columns: string[], rows: (string | number |
  { fils: Fils })[][]): PdfDoc => ({ kind: "list", title,
  sections: [{ table: { columns, rows } }] });

/** Open positions, with where each one stands. */
export function Requisitions() {
  const { data, state } = useDemo();
  const me = personFor(data, state.role);
  const rows = reqViews(data, state).filter((r) => state.role !== "manager"
    || r.hiringManagerId === me || r.request.raisedById === me);
  const cands = candViews(data, state);
  const open = (r: ReqView): number => cands.filter((c) =>
    c.requisitionId === r.key && !isClosed(c)).length;
  const pub = (r: ReqView): string => postOf(data, state, r).published
    ? "Published inside the bank" : "Not published";
  const em = state.role === "hr" || state.role === "gm";
  return (
    <FilterList title="Requisitions" rows={rows}
      lede="Open positions from the hiring requests, with the job post and
        the pipeline."
      back={{ label: "Recruiting", href: hubHref() }}
      rowKey={(r) => r.key} rowHref={(r) => itemHref("rec-requisition",
        r.key)}
      searchText={(r) => `${r.title} ${r.departmentText} ${r.key}`}
      segments={[{ id: "open", label: "Open", match: (r) =>
        r.status === "open" }, { id: "hold", label: "On hold",
        match: (r) => r.status === "on-hold" }, { id: "filled",
        label: "Filled", match: (r) => r.status === "filled" },
      { id: "all", label: "All", match: () => true }]}
      columns={[
        { key: "t", label: "Position", render: (r) => r.title },
        { key: "d", label: "Department", render: (r) => r.departmentText },
        { key: "g", label: "Seats", render: (r) =>
          `${r.headcount}, grade ${r.grade}` },
        { key: "p", label: "In the pipeline", render: (r) =>
          `${open(r)} open` },
        { key: "j", label: "Job post", render: (r) => pub(r) },
        ...(em ? [{ key: "e", label: "UAE nationals in the pipeline",
          end: true, render: (r: ReqView) => String(cands.filter((c) =>
            c.requisitionId === r.key && !isClosed(c) &&
            c.uaeNational).length) }] : [])]}
      pdf={(shown) => doc("Requisitions", ["Position", "Department",
        "Seats", "Grade", "Open candidates", "Job post"], shown.map((r) =>
        [r.title, r.departmentText, r.headcount, r.grade, open(r),
          pub(r)]))}
      empty="No open position yet. A signed-off hiring request opens one."
    />
  );
}

const IV_TONE: Record<keyof typeof IV_WORD, StatusTone> = { booked: "ok",
  held: "warn", done: "done", cancelled: "neutral" };

/** The interviews the viewer may open. */
export function Interviews() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const cands = candViews(data, state);
  const rows = intViews(data, state).filter((iv) => {
    const c = cands.find((x) => x.id === iv.candidateId);
    return c !== undefined && rightsFor(data, state, c).open;
  }).sort((a, b) => a.iso.localeCompare(b.iso));
  const who = (id: string): string => cands.find((c) => c.id === id)
    ?.name ?? id;
  return (
    <FilterList title="Interviews" rows={rows}
      lede="Booked interviews, and the scorecards still due."
      back={{ label: "Recruiting", href: hubHref() }}
      rowKey={(i) => i.id} rowHref={(i) => itemHref("rec-interview", i.id)}
      searchText={(i) => `${who(i.candidateId)} ${i.stageName}`}
      segments={[{ id: "up", label: "Booked", match: (i) =>
        i.status === "booked" }, { id: "due", label: "Scorecards due",
        match: (i) => i.status === "held" }, { id: "done", label: "Done",
        match: (i) => i.status === "done" }, { id: "all", label: "All",
        match: () => true }]}
      columns={[
        { key: "c", label: "Candidate", render: (i) => who(i.candidateId) },
        { key: "r", label: "Round", render: (i) => i.stageName },
        { key: "w", label: "When", render: (i) =>
          `${formatDate(i.iso, lang)}, ${i.time}` },
        { key: "p", label: "Panel", render: (i) => i.panelIds.map((p) =>
          nameOf(data, p)).join(", ") },
        { key: "s", label: "Status", end: true, render: (i) => (
          <StatusPill tone={IV_TONE[i.status]}>{IV_WORD[i.status]}
          </StatusPill>) }]}
      pdf={(shown) => doc("Interviews", ["Candidate", "Round", "Date",
        "Time", "Panel", "Status"], shown.map((i) => [who(i.candidateId),
        i.stageName, i.iso, i.time, i.panelIds.map((p) => nameOf(data, p))
          .join(", "), IV_WORD[i.status]]))}
      empty="No interview yet. Book one from a candidate." />
  );
}

const OFFER_TONE: Record<OfferState, StatusTone> = { signing: "warn",
  ready: "warn", sent: "neutral", accepted: "ok", declined: "neutral",
  stopped: "stop" };

/** Offers and where each one stands (HR and the General manager). */
export function Offers() {
  const { data, state } = useDemo();
  const rows = offerViews(data, state);
  return (
    <FilterList title="Offers" rows={rows}
      lede="Offers from the template, with who signs and the answer."
      back={{ label: "Recruiting", href: hubHref() }}
      rowKey={(o) => o.id} rowHref={(o) => itemHref("rec-offer", o.id)}
      searchText={(o) => `${o.candidateName} ${o.title} ${o.number}`}
      segments={[{ id: "sign", label: "To sign", match: (o) =>
        o.state === "signing" || o.state === "ready" },
      { id: "out", label: "Out", match: (o) => o.state === "sent" },
      { id: "answered", label: "Answered", match: (o) =>
        o.state === "accepted" || o.state === "declined" },
      { id: "all", label: "All", match: () => true }]}
      columns={[
        { key: "c", label: "Candidate", render: (o) => o.candidateName },
        { key: "t", label: "Role", render: (o) => o.title },
        { key: "n", label: "Letter", render: (o) => o.number },
        { key: "m", label: "Monthly pay", end: true, render: (o) => (
          <Money value={o.gross} size="sm" />) },
        { key: "s", label: "Status", end: true, render: (o) => (
          <StatusPill tone={OFFER_TONE[o.state]}>{OFFER_WORD[o.state]}
          </StatusPill>) }]}
      pdf={(shown) => doc("Offers", ["Candidate", "Role", "Letter",
        "Monthly pay", "Status"], shown.map((o) => [o.candidateName,
        o.title, o.number, { fils: o.gross }, OFFER_WORD[o.state]]))}
      empty="No offer yet. Prepare one from a candidate in the Interview
        stage." />
  );
}

export type { DemoData, DemoState };
