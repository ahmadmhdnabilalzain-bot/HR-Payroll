import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import {
  ApprovalForm,
  FilterList,
  KeyValues,
  RecordTabs,
} from "../../ui/templates";
import { History, type HistoryItem } from "../papers/History";
import { NotFound } from "../papers/Outside";
import { Stack, Status } from "../papers/Status";
import { countryName } from "../words";
import {
  declineWhy,
  travelIsOpen,
  travelRows,
  type TravelRow,
} from "./model";
import s from "./requests.module.css";
import { useRequests, type Requests } from "./useRequests";
import { TRAVEL_STATUS, VERB } from "./words";

const LIST = hrefOf("people", "requests", "travel");
const ENT = hrefOf("people", "requests", "travel", "entitlements");

/** P36: ticket requests and trips, with the entitlements one tap away. */
export function Travel() {
  const p = useRequests();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const rows = travelRows(p.data, p.state);
  const eligible = p.data.requests.entitlements().filter((x) => x.eligible);
  const trip = (r: TravelRow): string => t("swRequests.trTripDates",
    { from: p.when(r.departOn), to: p.when(r.returnOn) });
  return (
    <>
      <FilterList title={t("swRequests.trTitle")}
        lede={t("swRequests.trLede")}
        rows={rows} rowKey={(r) => r.id}
        searchText={(r) => `${p.nameOf(r.employeeId)} ${r.title}`}
        avatar={(r) => ({ id: r.employeeId, name: p.nameOf(r.employeeId) })}
        rowHref={(r) => hrefOf("people", "requests", "travel", r.id)}
        segments={[
          { id: "todo", label: t("swRequests.trSegToBook"),
            match: travelIsOpen },
          { id: "booked", label: t("swRequests.trSegBooked"),
            match: (r) => r.status === "booked" },
          { id: "all", label: t("swRequests.segAll"),
            match: () => true },
        ]}
        columns={[
          { key: "t", label: t("swRequests.trColTraveller"),
            render: (r) => (
              <Stack main={p.nameOf(r.employeeId)} sub={r.title} />) },
          { key: "d", label: t("swRequests.trColTrip"), render: trip },
          { key: "c", label: t("swRequests.colCabin"),
            render: (r) => r.cabin },
          { key: "s", label: t("swRequests.colStatus"), render: (r) => {
            const [key, tone] = TRAVEL_STATUS[r.status];
            return <Status word={t(key)} tone={tone} />;
          } },
        ]}
        empty={t("swRequests.trEmpty")}
        actions={(
          <>
            <a className={`${b.btn} ${b.secondary}`} href={ENT}>
              {t("swRequests.trEntitlements")}</a>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => setOpen(true)}>
              {t("swRequests.trRequestTicket")}</button>
          </>
        )} />
      <ApprovalForm key={p.state.nextReq} open={open}
        title={t("swRequests.trRequestFor")} maker={p.nameOf(p.me)}
        checker={p.nameOf(p.data.requests.ownerId)}
        submitLabel={t("swRequests.btnSendQueue")}
        onClose={() => setOpen(false)}
        fields={[
          { key: "who", label: t("swRequests.colFor"), kind: "select",
            required: true,
            options: eligible.map((x) => ({ value: x.employeeId,
              label: x.name })), initial: eligible[0]?.employeeId ?? "" },
          { key: "depart", label: t("swRequests.trLeavingOn"),
            kind: "date", required: true },
          { key: "return", label: t("swRequests.trBackOn"),
            kind: "date", required: true },
          { key: "note", label: t("swRequests.colNote"),
            kind: "textarea" },
        ]}
        onSubmit={(v) => {
          const depart = v["depart"] ?? "";
          const back = v["return"] ?? "";
          if (back <= depart) return t("swRequests.trReturnError");
          p.dispatch({ type: "req-new", draft: { kind: "travel",
            employeeId: v["who"] ?? "", raisedOn: p.data.requests.asOf,
            values: { depart, return: back, note: v["note"] ?? "" },
            by: p.me, role: p.state.role } });
          p.toast.show(t("swRequests.trSentMsg"));
          return null;
        }} />
    </>
  );
}

/** Who gets a ticket and when the next one falls due. */
export function Entitlements() {
  const p = useRequests();
  const { t } = useLocale();
  const rows = p.data.requests.entitlements();
  return (
    <FilterList title={t("swRequests.trEntitlements")}
      lede={p.data.requests.ticketBasis}
      rows={rows} rowKey={(r) => r.employeeId}
      searchText={(r) => r.name}
      avatar={(r) => ({ id: r.employeeId, name: r.name })}
      segments={[
        { id: "soon", label: t("swRequests.trSegDueSoon"),
          match: (r) => r.status === "soon" },
        { id: "elig", label: t("swRequests.trSegEntitled"),
          match: (r) => r.eligible },
        { id: "all", label: t("swRequests.trSegEveryone"),
          match: () => true },
      ]}
      columns={[
        { key: "n", label: t("swRequests.colPerson"), render: (r) => (
          <Stack main={r.name} sub={r.eligible
            ? countryName(r.homeCountry, p.lang)
            : t("swRequests.trUaeNational")} />) },
        { key: "c", label: t("swRequests.colCabin"),
          render: (r) => r.display.cabin },
        { key: "d", label: t("swRequests.trColNextFrom"), render: (r) =>
          r.dueOn === null ? t("swRequests.trNotIncluded")
            : p.when(r.dueOn.iso) },
        { key: "s", label: t("swRequests.colStatus"), render: (r) => (
          <Status word={r.display.status} tone={r.status === "soon"
            ? "warn" : "quiet"} />) },
      ]}
      empty={t("swRequests.trEntEmpty")}
      actions={<a className={`${b.btn} ${b.secondary}`} href={LIST}>
        {t("swRequests.trTicketRequests")}</a>} />
  );
}

function historyOf(p: Requests, r: TravelRow, t: T): HistoryItem[] {
  const raised: HistoryItem = { text: t("swRequests.trHistAsked",
    { name: p.nameOf(r.employeeId) }),
    when: p.when(r.raisedOn), tone: "info" };
  if (r.step === null) {
    return r.status === "open" ? [raised] : [raised, {
      text: r.status === "booked" ? t("swRequests.trBooked")
        : t("swRequests.trTravelled"),
      tone: r.status === "booked" ? "info" : "ok" }];
  }
  const [key, tone] = TRAVEL_STATUS[r.status];
  return [raised, { text: p.byLine(t(VERB[r.status] ?? key), r.step),
    tone }];
}

export function TravelRecord(props: { id: string }) {
  const p = useRequests();
  const { t } = useLocale();
  const r = travelRows(p.data, p.state).find((x) => x.id === props.id);
  if (r === undefined) {
    return <NotFound what="ticket request"
      back={t("swRequests.trBack")} href={LIST} />;
  }
  const [key] = TRAVEL_STATUS[r.status];
  const word = t(key);
  const set = (status: string, msg: string): void =>
    p.record(r.id, status, msg, r.step);
  const actions = r.status === "open" ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => set("booked", t("swRequests.trBookedMsg"))}>
        {t("swRequests.trMarkBooked")}</button>
      <DeclineControl label={t("swRequests.btnDecline")}
        title={t("swRequests.btnDecline")}
        submitLabel={t("swRequests.btnDecline")}
        className={`${b.btn} ${b.quiet}`}
        onDecline={(why) => p.record(r.id, "declined",
          t("swRequests.trDeclinedMsg"), r.step, why)} />
    </>
  ) : r.status === "booked" ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => set("done", t("swRequests.trTravelledMsg"))}>
        {t("swRequests.trMarkTravelled")}</button>
      {r.step !== null && (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => p.dispatch({ type: "req-undo", id: r.id })}>
          {t("swRequests.trBackToBook")}</button>
      )}
    </>
  ) : r.step !== null ? (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      onClick={() => p.dispatch({ type: "req-undo", id: r.id })}>
      {t("swRequests.btnReopen")}</button>
  ) : undefined;
  return (
    <RecordTabs person={r.employeeId}
      title={r.title} lede={`${p.nameOf(r.employeeId)}, ` +
      p.roleOf(r.employeeId)} back={{ label: t("swRequests.trBack"),
      href: LIST }}
    stats={[{ label: t("swRequests.colStatus"), value: word },
      { label: t("swRequests.trStatLeaving"),
        value: p.when(r.departOn) },
      { label: t("swRequests.trStatBack"),
        value: p.when(r.returnOn) }]}
    actions={actions}
    tabs={[
      { id: "trip", label: t("swRequests.trColTrip"), render: () => (
        <div className={s.block}>
          <Card as="section" labelledBy="trip-title" pad="md">
            <SectionHeader id="trip-title" level={3}
              title={t("swRequests.trColTrip")} />
            <KeyValues items={[
              { label: t("swRequests.trColTraveller"),
                value: <a className={s.link}
                href={hrefOf("people", r.employeeId)}>
                {p.nameOf(r.employeeId)}</a> },
              { label: t("swRequests.trKvTo"),
                value: countryName(r.homeCountry, p.lang) },
              { label: t("swRequests.colCabin"), value: r.cabin },
              { label: t("swRequests.colAssignedTo"),
                value: p.nameOf(r.assignedTo) },
              ...(r.note === "" ? [] : [{
                label: t("swRequests.colNote"),
                value: r.note }]),
            ]} />
            <a className={s.link} href={ENT}>
              {t("swRequests.trSeeEntitlements")}</a>
            <DeclineReason reason={declineWhy(r.step)} />
          </Card>
        </div>) },
      { id: "history", label: t("swRequests.tabHistory"),
        render: () => <History items={historyOf(p, r, t)} /> },
    ]} />
  );
}
