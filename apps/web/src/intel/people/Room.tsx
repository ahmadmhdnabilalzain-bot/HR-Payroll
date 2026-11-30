import { useState, type ReactNode } from "react";
import { openOutcome, ROOM_SECTIONS, type RoomLink } from "./data";
import { addDays } from "@payroll/engine";
import { useDemo } from "../../demo/state";
import { Viewer } from "../../docs/Viewer";
import { formatMoney } from "../../i18n/format";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { amountsHidden, maskMoney } from "../../ui/mask";
import { Money } from "../../ui/Money";
import { Empty, PageHead } from "../../ui/templates";
import { canRoom, canRoomWrite } from "./access";
import { roomLogDoc } from "./docs";
import { css as s, dayText, demoMs, ihref, Mark, NotAvailable, Notice,
  OutsideFrame, Strip } from "./parts";
import { roomPages } from "./roomPages";
import { gratuityLiability } from "./source";
import { act, intelStore, type RoomDoc } from "./state";
import { useStore } from "./store";
import { useIntel, type Intel } from "./useIntel";
import { SampleEmpty } from "../../ux/flow/SampleEmpty";

const when = (ms: number): string => new Date(ms).toLocaleString("en-GB",
  { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
    timeZone: "Asia/Dubai" });

const token = (): string => {
  const a = new Uint8Array(10);
  globalThis.crypto.getRandomValues(a);
  return `rm-${Array.from(a, (x) => x.toString(16).padStart(2, "0"))
    .join("")}`;
};

const OPTIONS: readonly { id: string; label: string; hours: number }[] = [
  { id: "std", label: "The company's usual lifetime", hours: 0 },
  { id: "24", label: "24 hours", hours: 24 },
  { id: "1", label: "1 hour", hours: 1 },
  { id: "now", label: "Demo: expires at once", hours: -1 }];

/** The lines of a document that the product worked out itself. */
function figuresOf(i: Intel, d: RoomDoc, hide: boolean): string[] {
  const m = (t: string): string => hide ? maskMoney(t) : t;
  if (d.id === "rd-004") {
    const h = i.d.headline();
    return [`Headcount on the ${h.runMonth} run: ${h.headcount}; employed ` +
      `today: ${h.activeToday}.`, m(`Net pay: ${formatMoney(h.netTotalFils,
      "en")}. Gross pay: ${formatMoney(h.grossTotalFils, "en")}.`)];
  }
  if (d.id === "rd-005") {
    const g = gratuityLiability();
    return [m(`Counted as at ${g.asOf}: ${g.display.total}.`),
      g.display.counts, g.basis];
  }
  return [];
}

/** `#/intel/room`: documents, links, the log. */
export function RoomPage() {
  const i = useIntel();
  const log = i.is.roomLog;
  if (!i.is.settings.flags.dataroom || !canRoom(i.viewer)) {
    return <NotAvailable />;
  }
  const write = canRoomWrite(i.viewer);
  const rows = log.map((r) => ({ at: when(r.at),
    doc: i.is.roomDocs.find((x) => x.id === r.docId)?.title ?? r.docId,
    link: r.linkLabel, outcome: r.outcome }));
  return (
    <section className={s.page} aria-labelledby="rm-h">
      <PageHead id="rm-h" title="Data room"
        state={{ word: `${String(i.is.roomLinks.filter((l) => !l.revoked &&
          l.expiresAt > demoMs(i.today)).length)} links in use` }}
        lede={"Documents for an investor, an auditor or the board, shared " +
          "by a link that expires. Every open is logged and every page " +
          "says who it was shared with."}
        back={{ label: "Reports", href: "#/s/reports" }} />
      <Strip items={[["Documents", i.is.roomDocs.length],
        ["Links in use", i.is.roomLinks.filter((l) => !l.revoked &&
          l.expiresAt > demoMs(i.today)).length],
        ["Opens logged", log.length]]} />
      <Docs i={i} write={write} />
      <Links i={i} write={write} />
      <DemoClock i={i} />
      <div className={s.section}>
        <div className={s.cardHead}>
          <h2 className={s.h2}>Who opened what</h2>
          <DownloadDoc doc={() => roomLogDoc(rows, i.today)}
            filename="data-room-access-log" />
        </div>
        {rows.length === 0 ? <Empty compact title="Nothing opened yet" /> : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">Access log</caption>
              <thead><tr><th scope="col">When</th>
                <th scope="col">Document</th><th scope="col">Link</th>
                <th scope="col">Outcome</th></tr></thead>
              <tbody>
                {rows.map((r, n) => (
                  <tr key={n}><td>{r.at}</td><td>{r.doc}</td>
                    <td>{r.link}</td><td>{r.outcome}</td></tr>))}
              </tbody>
            </table>
          </div>)}
      </div>
    </section>
  );
}

function Docs(p: { i: Intel; write: boolean }) {
  const { i } = p;
  const [open, setOpen] = useState<string | null>(null);
  const hide = amountsHidden(i.s);
  const g = gratuityLiability();
  const doc = i.is.roomDocs.find((d) => d.id === open);
  return (
    <div className={s.section}>
      <h2 className={s.h2}>Documents</h2>
      <p className={s.muted}>Entered by finance or HR as records. The
        product computes no grant or vesting figure. The end-of-service
        liability below is the payroll engine's own.</p>
      <div className={s.card}>
        <div className={s.row}>
          <span>End-of-service liability, as at {dayText(g.asOf)}</span>
          <Money value={g.total} size="md" />
        </div>
        <p className={s.muted}>{g.basis}</p>
      </div>
      {ROOM_SECTIONS.map((sec) => (
        <div key={sec} className={s.card}>
          <h3 className={s.cardTitle}>{sec}</h3>
          <ul className={s.list}>
            {i.is.roomDocs.filter((d) => d.section === sec).map((d) => (
              <li key={d.id} className={s.item}>
                <div className={s.row}>
                  <strong>{d.title}</strong>
                  <span className={s.muted}>{d.enteredBy},
                    {" "}{dayText(d.enteredOn)}, {d.fileName}</span>
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    onClick={() => {
                      i.do({ type: "room-open", token: "internal",
                        docId: d.id, now: demoMs(i.today) });
                      i.audit("reports.room-opened", "Data room",
                        "A data room document was opened.");
                      setOpen(d.id);
                    }}>Open</button>
                </div>
              </li>))}
          </ul>
        </div>))}
      {doc !== undefined && (
        <div className={s.section}>
          <div className={s.cardHead}>
            <h3 className={s.cardTitle}>{doc.title}</h3>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setOpen(null)}>Close</button>
          </div>
          <Viewer title={doc.title} startPage={0} pages={roomPages({
            title: doc.title, section: doc.section,
            enteredBy: doc.enteredBy, enteredOn: doc.enteredOn,
            summary: doc.summary, figures: figuresOf(i, doc, hide),
            pages: doc.pages, recipient: "internal use",
            day: i.today })} />
        </div>)}
      {p.write && <Enter i={i} />}
    </div>
  );
}

function Enter(p: { i: Intel }) {
  const { i } = p;
  const [sec, setSec] = useState(ROOM_SECTIONS[0] ?? "");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState("");
  const [note, setNote] = useState("");
  const ok = title.trim() !== "" && file.trim() !== "";
  return (
    <form className={s.card} onSubmit={(e) => {
      e.preventDefault();
      if (!ok) return;
      i.do({ type: "room-add", doc: { id: `rd-${String(
        i.is.roomDocs.length + 1).padStart(3, "0")}`, section: sec,
      title: title.trim(), enteredBy: i.viewer.role === "hr" ? "HR manager"
        : i.viewer.role === "gm" ? "General manager" : "Finance officer",
      enteredOn: i.today, fileName: file.trim(), pages: 1,
      summary: note.trim() === "" ? ["Entered as a record."] : [note.trim()],
      live: false } });
      i.audit("reports.room-doc-added", "Data room",
        "A document was added to the data room.");
      setTitle(""); setFile(""); setNote("");
    }}>
      <h3 className={s.cardTitle}>Enter a document</h3>
      <div className={s.form}>
        <label className={s.field}>Section
          <select className={s.input} value={sec}
            onChange={(e) => setSec(e.target.value)}>
            {ROOM_SECTIONS.map((x) => <option key={x}>{x}</option>)}
          </select></label>
        <label className={s.field}>Title
          <input className={s.input} value={title}
            onChange={(e) => setTitle(e.target.value)} /></label>
        <label className={s.field}>File name
          <input className={s.input} value={file}
            onChange={(e) => setFile(e.target.value)} /></label>
        <label className={s.field}>A line about it
          <input className={s.input} value={note}
            onChange={(e) => setNote(e.target.value)} /></label>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.secondary}`}
            disabled={!ok}>Add to the room</button>
        </div>
      </div>
    </form>
  );
}

function Links(p: { i: Intel; write: boolean }) {
  const { i } = p;
  const [label, setLabel] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  const [life, setLife] = useState("std");
  const now = demoMs(i.today);
  const ok = label.trim() !== "" && ids.length > 0;
  const make = (): void => {
    const o = OPTIONS.find((x) => x.id === life) ?? OPTIONS[0]!;
    const hours = o.hours === 0 ? i.is.settings.linkHours : o.hours;
    const link: RoomLink = { id: `ln-${String(i.is.roomLinks.length + 1)}`,
      token: token(), label: label.trim(), docIds: ids,
      expiresAt: demoMs(i.today, hours < 0 ? 0 : hours * 3600_000),
      revoked: false };
    i.do({ type: "room-link", link });
    i.audit("reports.room-link-made", "Data room",
      "A data room link was made.");
    setLabel(""); setIds([]);
  };
  return (
    <div className={s.section}>
      <h2 className={s.h2}>Links</h2>
      {p.write && (
        <form className={s.card} onSubmit={(e) => {
          e.preventDefault();
          if (ok) make();
        }}>
          <h3 className={s.cardTitle}>Make a link</h3>
          <div className={s.form}>
            <label className={s.field}>Who it is for
              <input className={s.input} value={label}
                onChange={(e) => setLabel(e.target.value)} /></label>
            <fieldset className={s.field}>
              <legend>Documents</legend>
              {i.is.roomDocs.map((d) => (
                <label key={d.id} className={s.check}>
                  <input type="checkbox" checked={ids.includes(d.id)}
                    onChange={(e) => setIds(e.target.checked
                      ? [...ids, d.id] : ids.filter((x) => x !== d.id))} />
                  <span>{d.title}</span></label>))}
            </fieldset>
            <label className={s.field}>Lasts
              <select className={s.input} value={life}
                onChange={(e) => setLife(e.target.value)}>
                {OPTIONS.map((o) => <option key={o.id} value={o.id}>
                  {o.id === "std" ? `${o.label} (${
                    i.is.settings.linkHours} hours)` : o.label}</option>)}
              </select></label>
            <div className={s.row}>
              <button type="submit" className={`${b.btn} ${b.primary}`}
                disabled={!ok}>Make the link</button>
            </div>
          </div>
        </form>)}
      {i.is.roomLinks.length === 0 ? <SampleEmpty kind="links" compact
        title="No links yet" /> : (
        <ul className={s.list}>
          {i.is.roomLinks.map((l) => {
            const out = openOutcome(l, l.docIds[0] ?? "", now);
            const opens = i.is.roomLog.filter((r) => r.linkLabel ===
              l.label && r.outcome === "ok").length;
            return (
              <li key={l.id} className={s.item}>
                <div className={s.row}>
                  <strong>{l.label}</strong>
                  <Mark state={out === "ok" ? "open" : "off"}>
                    {out === "ok" ? "Active" : out === "revoked" ? "Revoked"
                      : "Expired"}</Mark>
                  <span className={s.muted}>until {when(l.expiresAt)},
                    {" "}{l.docIds.length} documents, opened {opens} times
                  </span>
                </div>
                <div className={s.row}>
                  <a className={s.link} href={ihref("share", l.token)}>
                    Open as the link holder (demo)</a>
                  {p.write && out === "ok" && (
                    <button type="button" className={`${b.btn} ${b.secondary}`}
                      onClick={() => {
                        i.do({ type: "room-revoke", id: l.id });
                        i.audit("reports.room-link-revoked", "Data room",
                          "A data room link was revoked.");
                      }}>Revoke</button>)}
                </div>
              </li>);
          })}
        </ul>)}
    </div>
  );
}

/**
 * `#/intel/share/<token>`: what the person who holds a link sees. No
 * navigation and no other data. A link that has expired or been revoked
 * says so and shows nothing. Every document opened is logged.
 */
export function SharePage(p: { token: string }) {
  const { data, state } = useDemo();
  const is = useStore(intelStore);
  const [open, setOpen] = useState<string | null>(null);
  const link = is.roomLinks.find((l) => l.token === p.token);
  const frame = (c: ReactNode) => (
    <OutsideFrame company={data.companyName.en}
      sub="Documents shared with you">{c}</OutsideFrame>);
  const today = is.demoDay ?? data.people.asOf;
  const now = demoMs(today);
  if (!is.settings.flags.dataroom || link === undefined) {
    return frame(<Notice strong title="Not available">This link is not
      valid.</Notice>);
  }
  const state1 = openOutcome(link, link.docIds[0] ?? "", now);
  if (state1 === "revoked" || state1 === "expired") {
    return frame(<Notice strong title={state1 === "revoked"
      ? "This link has been withdrawn" : "This link has expired"}>
      Ask the company for a new one.</Notice>);
  }
  const hide = amountsHidden(state);
  const doc = is.roomDocs.find((d) => d.id === open);
  const day = data.people.asOf;
  const figs = (d: RoomDoc): string[] => {
    const m = (t: string): string => hide ? maskMoney(t) : t;
    if (d.id === "rd-004") {
      const h = data.headline();
      return [`Headcount on the ${h.runMonth} run: ${h.headcount}; ` +
        `employed today: ${h.activeToday}.`, m(`Net pay: ${formatMoney(
        h.netTotalFils, "en")}. Gross pay: ${formatMoney(h.grossTotalFils,
        "en")}.`)];
    }
    if (d.id === "rd-005") {
      const g = gratuityLiability();
      return [m(`Counted as at ${g.asOf}: ${g.display.total}.`), g.basis];
    }
    return [];
  };
  return frame(
    <div className={s.section}>
      <p className={s.body}>Shared with {link.label}. Confidential. The link
        works until {when(link.expiresAt)}.</p>
      <ul className={s.list}>
        {link.docIds.map((id) => {
          const d = is.roomDocs.find((x) => x.id === id);
          return d === undefined ? null : (
            <li key={id} className={s.item}>
              <div className={s.row}>
                <strong>{d.title}</strong>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => {
                    const out = openOutcome(link, d.id, now);
                    act({ type: "room-open", token: p.token, docId: d.id,
                      now });
                    setOpen(out === "ok" ? d.id : null);
                  }}>Open</button>
              </div>
            </li>);
        })}
      </ul>
      {doc !== undefined && link.docIds.includes(doc.id) && (
        <Viewer title={doc.title} startPage={0} pages={roomPages({
          title: doc.title, section: doc.section, enteredBy: doc.enteredBy,
          enteredOn: doc.enteredOn, summary: doc.summary, figures: figs(doc),
          pages: doc.pages, recipient: link.label, day })} />)}
    </div>);
}

/** The demo has no wall clock (links expire on the demo's own day), so
 * expiry is shown by moving the demo's day on. */
function DemoClock(p: { i: Intel }) {
  const { i } = p;
  return (
    <div className={s.row}>
      <span className={s.muted}>Demo day: {dayText(i.today)}.</span>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => i.do({ type: "demo-day",
          day: addDays(i.today, 3) })}>Demo: move the day on by 3 days
      </button>
      {i.is.demoDay !== null && <button type="button"
        className={`${b.btn} ${b.secondary}`}
        onClick={() => i.do({ type: "demo-day", day: null })}>
        Demo: back to the real day</button>}
    </div>
  );
}
