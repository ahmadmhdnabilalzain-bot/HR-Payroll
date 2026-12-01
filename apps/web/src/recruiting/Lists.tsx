import type { Fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import type { PdfDoc } from "../pdf";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import type { MessageKey } from "../i18n/t";
import { Money } from "../ui/Money";
import { StatusChip, type KitTone } from "../ui/kit";
import { FilterList } from "../ui/templates";
import { rightsFor } from "./access";
import { candViews, intViews, isClosed, nameOf, postOf } from "./log";
import { offerViews, OFFER_KEY, type OfferState } from "./offers";
import { reqViews, type ReqView } from "./reqs";
import { hubHref } from "./nav";
import { theEmployer } from "../tenant/say";

const IV_WORD = { booked: "swRecruiting.ivWordBooked",
  held: "swRecruiting.ivWordHeld", done: "swRecruiting.ivWordDone",
  cancelled: "swRecruiting.ivWordCancelled" } as const satisfies
  Record<string, MessageKey>;

/** The viewer's own rows of a list as a document (CSV, Excel, PDF). */
const doc = (title: string, columns: string[], rows: (string | number |
  { fils: Fils })[][]): PdfDoc => ({ kind: "list", title,
  sections: [{ table: { columns, rows } }] });

/** Open positions, with where each one stands. */
export function Requisitions() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const me = personFor(data, state.role);
  const rows = reqViews(data, state).filter((r) => state.role !== "manager"
    || r.hiringManagerId === me || r.request.raisedById === me);
  const cands = candViews(data, state);
  const open = (r: ReqView): number => cands.filter((c) =>
    c.requisitionId === r.key && !isClosed(c)).length;
  const pub = (r: ReqView): string => postOf(data, state, r).published
    ? t("swRecruiting.reqPublishedInside", { employer: theEmployer() })
    : t("swRecruiting.reqNotPublished");
  const em = state.role === "hr" || state.role === "gm";
  return (
    <FilterList title={t("swRecruiting.reqListTitle")} rows={rows}
      lede={t("swRecruiting.reqListLede")}
      back={{ label: t("swRecruiting.listBack"), href: hubHref() }}
      summary={[]} rowKey={(r) => r.key}
      rowHref={(r) => itemHref("rec-requisition", r.key)}
      searchText={(r) => `${r.title} ${r.departmentText} ${r.key}`}
      segments={[{ id: "open", label: t("swRecruiting.reqSegOpen"),
        match: (r) => r.status === "open" }, { id: "hold",
        label: t("swRecruiting.reqSegHold"),
        match: (r) => r.status === "on-hold" }, { id: "filled",
        label: t("swRecruiting.reqSegFilled"),
        match: (r) => r.status === "filled" },
      { id: "all", label: t("swRecruiting.listAll"), match: () => true }]}
      columns={[
        { key: "t", label: t("swRecruiting.reqColPosition"),
          render: (r) => r.title },
        { key: "d", label: t("swRecruiting.reqColDepartment"),
          render: (r) => r.departmentText },
        { key: "g", label: t("swRecruiting.reqColSeats"), render: (r) =>
          t("swRecruiting.reqSeatsGrade", { seats: r.headcount,
            grade: r.grade }) },
        { key: "p", label: t("swRecruiting.reqColPipeline"), render: (r) =>
          t("swRecruiting.reqOpenCount", { n: open(r) }) },
        { key: "j", label: t("swRecruiting.reqColPost"),
          render: (r) => pub(r) },
        ...(em ? [{ key: "e", label: t("swRecruiting.reqColUae"),
          end: true, render: (r: ReqView) => String(cands.filter((c) =>
            c.requisitionId === r.key && !isClosed(c) &&
            c.uaeNational).length) }] : [])]}
      pdf={(shown) => doc(t("swRecruiting.reqListTitle"), [
        t("swRecruiting.reqColPosition"), t("swRecruiting.reqColDepartment"),
        t("swRecruiting.reqColSeats"), t("swRecruiting.reqPdfGrade"),
        t("swRecruiting.reqPdfOpenCands"), t("swRecruiting.reqColPost")],
      shown.map((r) =>
        [r.title, r.departmentText, r.headcount, r.grade, open(r),
          pub(r)]))}
      empty={t("swRecruiting.reqEmpty")}
    />
  );
}

const IV_TONE: Record<keyof typeof IV_WORD, KitTone> = { booked: "positive",
  held: "attention", done: "info", cancelled: "neutral" };

/** The interviews the viewer may open. */
export function Interviews() {
  const { data, state } = useDemo();
  const { lang, t } = useLocale();
  const cands = candViews(data, state);
  const rows = intViews(data, state).filter((iv) => {
    const c = cands.find((x) => x.id === iv.candidateId);
    return c !== undefined && rightsFor(data, state, c).open;
  }).sort((a, b) => a.iso.localeCompare(b.iso));
  const who = (id: string): string => cands.find((c) => c.id === id)
    ?.name ?? id;
  return (
    <FilterList title={t("swRecruiting.ivListTitle")} rows={rows}
      lede={t("swRecruiting.ivListLede")}
      back={{ label: t("swRecruiting.listBack"), href: hubHref() }}
      summary={[]} rowKey={(i) => i.id}
      rowHref={(i) => itemHref("rec-interview", i.id)}
      avatar={(i) => ({ id: i.candidateId, name: who(i.candidateId) })}
      searchText={(i) => `${who(i.candidateId)} ${i.stageName}`}
      segments={[{ id: "up", label: t("swRecruiting.ivSegBooked"),
        match: (i) => i.status === "booked" }, { id: "due",
        label: t("swRecruiting.ivSegDue"),
        match: (i) => i.status === "held" }, { id: "done",
        label: t("swRecruiting.ivSegDone"),
        match: (i) => i.status === "done" }, { id: "all",
        label: t("swRecruiting.listAll"), match: () => true }]}
      columns={[
        { key: "c", label: t("swRecruiting.listColCandidate"),
          render: (i) => who(i.candidateId) },
        { key: "r", label: t("swRecruiting.ivColRound"),
          render: (i) => i.stageName },
        { key: "w", label: t("swRecruiting.ivColWhen"), render: (i) =>
          `${formatDate(i.iso, lang)}, ${i.time}` },
        { key: "p", label: t("swRecruiting.listColPanel"),
          render: (i) => i.panelIds.map((p) => nameOf(data, p))
            .join(", ") },
        { key: "s", label: t("swRecruiting.listColStatus"), end: true,
          render: (i) => (
          <StatusChip tone={IV_TONE[i.status]} quiet>{t(
            IV_WORD[i.status])}</StatusChip>) }]}
      pdf={(shown) => doc(t("swRecruiting.ivListTitle"), [
        t("swRecruiting.listColCandidate"), t("swRecruiting.ivColRound"),
        t("swRecruiting.ivPdfDate"), t("swRecruiting.ivPdfTime"),
        t("swRecruiting.listColPanel"), t("swRecruiting.listColStatus")],
      shown.map((i) => [who(i.candidateId),
        i.stageName, i.iso, i.time, i.panelIds.map((p) => nameOf(data, p))
          .join(", "), t(IV_WORD[i.status])]))}
      empty={t("swRecruiting.ivEmpty")} />
  );
}

const OFFER_TONE: Record<OfferState, KitTone> = { signing: "attention",
  ready: "attention", sent: "neutral", accepted: "positive",
  declined: "neutral", stopped: "critical" };

/** Offers and where each one stands (HR and the General manager). */
export function Offers() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const rows = offerViews(data, state);
  return (
    <FilterList title={t("swRecruiting.offListTitle")} rows={rows}
      lede={t("swRecruiting.offListLede")}
      back={{ label: t("swRecruiting.listBack"), href: hubHref() }}
      summary={[]} rowKey={(o) => o.id}
      rowHref={(o) => itemHref("rec-offer", o.id)}
      avatar={(o) => ({ id: o.id, name: o.candidateName })}
      searchText={(o) => `${o.candidateName} ${o.title} ${o.number}`}
      segments={[{ id: "sign", label: t("swRecruiting.offSegSign"),
        match: (o) => o.state === "signing" || o.state === "ready" },
      { id: "out", label: t("swRecruiting.offSegOut"),
        match: (o) => o.state === "sent" },
      { id: "answered", label: t("swRecruiting.offSegAnswered"),
        match: (o) => o.state === "accepted" || o.state === "declined" },
      { id: "all", label: t("swRecruiting.listAll"), match: () => true }]}
      columns={[
        { key: "c", label: t("swRecruiting.listColCandidate"),
          render: (o) => o.candidateName },
        { key: "t", label: t("swRecruiting.listColRole"),
          render: (o) => o.title },
        { key: "n", label: t("swRecruiting.offColLetter"),
          render: (o) => o.number },
        { key: "m", label: t("swRecruiting.offColPay"), end: true,
          render: (o) => (<Money value={o.gross} size="sm" />) },
        { key: "s", label: t("swRecruiting.listColStatus"), end: true,
          render: (o) => (
          <StatusChip tone={OFFER_TONE[o.state]} quiet>{t(
            OFFER_KEY[o.state])}</StatusChip>) }]}
      pdf={(shown) => doc(t("swRecruiting.offListTitle"), [
        t("swRecruiting.listColCandidate"), t("swRecruiting.listColRole"),
        t("swRecruiting.offColLetter"), t("swRecruiting.offColPay"),
        t("swRecruiting.listColStatus")], shown.map((o) => [o.candidateName,
        o.title, o.number, { fils: o.gross }, t(OFFER_KEY[o.state])]))}
      empty={t("swRecruiting.offEmpty")} />
  );
}

