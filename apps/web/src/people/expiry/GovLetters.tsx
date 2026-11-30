import { seatOf } from "../../nav/seats";
import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { OpenDocument } from "../../docs/OpenDocument";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import {
  FilterList,
  KeyValues,
  PageFoot,
  PageHead,
  Paper,
  RecordTabs,
  StatusPill,
  type StatusTone,
} from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { NotFound } from "../papers/Outside";
import { dayText } from "../words";
import s from "./expiry.module.css";
import {
  GOV_FLOW,
  governmentLetterCounts,
  governmentLetters,
  hrHandling,
  hrPeople,
  isHr,
  itemHref,
  type GovView,
} from "./model";

const LIST = hrefOf("people", "papers", "gov-letters");

const TONE: Record<string, StatusTone> = { new: "warn",
  "in-progress": "neutral", replied: "done", closed: "done" };

function GovPill(p: { l: GovView; words: Record<string, string> }) {
  return <StatusPill tone={p.l.overdue ? "stop"
    : TONE[p.l.status] ?? "neutral"}>{p.words[p.l.status]}</StatusPill>;
}

/**
 * Government letters (`#/people/papers/gov-letters`): notices and
 * queries from authorities, overdue first. HR owns them; the GM sees
 * one line.
 */
export function GovLetters() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  if (state.role === "gm") {
    return (
      <div className={s.frame}>
        <PageHead title="Government letters"
          lede="Notices and queries from authorities, answered by HR." />
        <p className={s.line}>HR is handling:{" "}
          <strong>{hrHandling(data, state)}</strong></p>
        <PageFoot />
      </div>
    );
  }
  const rows = governmentLetters(data, state);
  const n = governmentLetterCounts(data, state);
  const words = data.expiry.govStatusWord;
  return (
    <FilterList title="Government letters"
      lede="Letters and notices from authorities: who owns each one, when
        the reply is due and where it stands. Overdue first."
      rows={rows} rowKey={(l) => l.id}
      searchText={(l) => `${l.authority} ${l.subject} ${l.reference}`}
      searchPlaceholder="Search an authority or a subject"
      meta={<ul className={s.counts} aria-label="Counts">
        <li>Open <strong>{n.open}</strong></li>
        <li>Overdue <strong>{n.overdue}</strong></li>
        <li>Due today <strong>{n.dueToday}</strong></li>
      </ul>}
      segments={[
        { id: "open", label: "Open", match: (l) => l.status === "new" ||
          l.status === "in-progress" },
        { id: "replied", label: "Replied", match: (l) =>
          l.status === "replied" },
        { id: "closed", label: "Closed", match: (l) =>
          l.status === "closed" },
        { id: "all", label: "All", match: () => true },
      ]}
      rowHref={(l) => itemHref("gov-letter", l.id)}
      columns={[
        { key: "sub", label: "Letter", render: (l) => (
          <span>{l.subject}<span className={s.meta}>{" "}· {l.authority}
          </span></span>) },
        { key: "due", label: "Reply due", render: (l) => (
          <span>{dayText(l.dueOn, lang)}<span className={s.meta}>
            {" "}· {l.dueWords}</span></span>) },
        { key: "own", label: "Owner", render: (l) =>
          data.employee(l.ownerId).name[lang] },
        { key: "st", label: "Status", render: (l) =>
          <GovPill l={l} words={words} /> },
      ]}
      empty="No letters here." />
  );
}

/**
 * SEAM (pdf1): the draft reply as a letter on letterhead. Today it is
 * the shared `Paper` template (prints alone); when the shared PDF
 * generator lands in src/pdf/, its download goes beside it.
 */
function ReplyLetter(p: { l: GovView; text: string; by: string }) {
  const { data } = useDemo();
  const { lang } = useLocale();
  return (
    <Paper label="Letter" company={data.companyName[lang]}
      title={`Re: ${p.l.subject}`} reference={p.l.reference}
      date={dayText(data.expiry.asOf, lang)}
      sign={`${data.employee(p.by).name[lang]}, ` +
        data.employee(p.by).role[lang]}>
      <p>{p.l.authority}</p>
      {p.text.split("\n").filter((x) => x.trim() !== "").map((x, i) =>
        <p key={i}>{x}</p>)}
    </Paper>
  );
}

const draftOf = (l: GovView): string => `Thank you for your letter ` +
  `${l.reference}.\n` + l.asks.map((a) => `${a}: enclosed.`).join("\n") +
  "\nPlease contact HR with any question.";

/** One letter: what it asks, the reply, the comments, the owner. */
export function GovLetterRecord(p: { id: string }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const l = governmentLetters(data, state).find((x) => x.id === p.id);
  const [comment, setComment] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  if (l === undefined || !isHr(seatOf(state))) {
    return <NotFound what="letter" back="Government letters" href={LIST} />;
  }
  const me = personFor(data, state.role);
  const on = data.expiry.asOf;
  const name = (id: string) => data.employee(id).name[lang];
  const when = (iso: string) => dayText(iso, lang);
  const words = data.expiry.govStatusWord;
  const at = GOV_FLOW.indexOf(l.status);
  const next = GOV_FLOW[at + 1];
  const setStatus = (to: GovView["status"]): void => {
    const prev = state.govStatus[l.id] ?? null;
    dispatch({ type: "gov-status", id: l.id, status: to });
    toast.show(`Marked ${words[to].toLowerCase()}.`,
      () => dispatch({ type: "gov-status", id: l.id, status: prev }));
  };
  const saveReply = (text: string): void => {
    const prev = state.govReplies[l.id];
    dispatch({ type: "gov-reply", reply: { letterId: l.id, text, by: me,
      role: state.role, on } });
    setReply(null);
    toast.show("Reply drafted.", () => dispatch(prev === undefined
      ? { type: "gov-unreply", letterId: l.id }
      : { type: "gov-reply", reply: prev }));
  };
  const addComment = (): void => {
    const text = comment.trim();
    if (text === "") return;
    dispatch({ type: "gov-comment", draft: { letterId: l.id, text, by: me,
      role: state.role, on } });
    setComment("");
    toast.show("Comment added.");
  };
  const assign = (to: string): void => {
    const prev = state.govOwner[l.id] ?? null;
    dispatch({ type: "gov-assign", id: l.id, ownerId: to });
    toast.show(`Handed to ${name(to)}.`, () => dispatch({
      type: "gov-assign", id: l.id, ownerId: prev }));
  };
  const history = [{ when: when(l.receivedOn), what: `Received from ` +
    l.authority }, ...l.comments.map((c) => ({ when: when(c.on),
    what: `${name(c.byId)}: ${c.text}` })),
  ...(l.reply === null ? [] : [{ when: when(l.reply.on),
    what: `Reply drafted by ${name(l.reply.by)}` }]),
  ...(l.repliedOn === null ? [] : [{ when: when(l.repliedOn),
    what: "Replied" }]),
  ...(state.govOwner[l.id] === undefined ? [] : [{ when: when(on),
    what: `Handed to ${name(l.ownerId)}` }]),
  ...(state.govStatus[l.id] === undefined ? [] : [{ when: when(on),
    what: `Marked ${words[l.status].toLowerCase()}` }])];
  return (
    <RecordTabs title={l.subject} lede={l.authority}
      back={{ label: "Government letters", href: LIST }}
      status={{ word: l.overdue ? `${words[l.status]}, overdue`
        : words[l.status], tone: l.overdue ? "stop"
        : TONE[l.status] ?? "neutral" }}
      stats={[{ label: "Reply due", value: when(l.dueOn) },
        { label: "When", value: l.dueWords }]}
      next={next === undefined ? "Nothing left to do."
        : next === "in-progress" ? "Start work: read the asks and hand " +
          "it to the right person." : next === "replied"
          ? "Draft the reply, then mark it replied."
          : "Close it once the authority has acknowledged the reply."}
      {...(next === undefined ? {} : { actions: (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => setStatus(next)}>
          {next === "in-progress" ? "Start work" : next === "replied"
            ? "Mark replied" : "Close"}</button>) })}
      history={history}
      tabs={[
        { id: "letter", label: "Letter", render: () => (
          <div className={s.field}>
            <p className={s.line}>{l.summary}</p>
            <ol className={s.asks}>{l.asks.map((x) => <li key={x}>{x}</li>)}
            </ol>
            <ul className={s.chips} aria-label="Attachments">
              {l.attachments.map((f) => (
                <li key={f.name} className={s.chip}>
                  <OpenDocument kind="gov-letter" subject={l.id}>
                    {f.name}</OpenDocument> · {f.size}</li>
              ))}
            </ul>
            <KeyValues items={[
              { label: "Reference", value: l.reference },
              { label: "Received", value: when(l.receivedOn) },
              { label: "About", value: l.employeeId === null
                ? "The company" : name(l.employeeId) },
            ]} />
          </div>) },
        { id: "reply", label: "Reply", render: () => reply !== null ? (
          <div className={s.field}>
            <label htmlFor="gov-reply">Reply</label>
            <textarea id="gov-reply" value={reply}
              onChange={(e) => setReply(e.target.value)} />
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => saveReply(reply)}>Save the draft</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setReply(null)}>Cancel</button>
            </div>
          </div>) : (
          <div className={s.field}>
            {l.reply !== null && <ReplyLetter l={l} text={l.reply.text}
              by={l.reply.by} />}
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setReply(l.reply?.text ?? draftOf(l))}>
                {l.reply === null ? "Reply" : "Edit the reply"}</button>
            </div>
          </div>) },
        { id: "comments", label: "Comments", render: () => (
          <div className={s.field}>
            <ul className={s.thread}>
              {l.comments.map((c) => (
                <li key={c.id}>
                  <span className={s.meta}>{name(c.byId)} ·{" "}
                    {when(c.on)}</span>
                  <span>{c.text}</span>
                  {c.isNew && <button type="button"
                    className={`${b.btn} ${b.quiet}`} onClick={() =>
                      dispatch({ type: "gov-uncomment", id: c.id })}>
                    Remove</button>}
                </li>
              ))}
            </ul>
            <label htmlFor="gov-comment">Add a comment</label>
            <textarea id="gov-comment" value={comment}
              onChange={(e) => setComment(e.target.value)} />
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                disabled={comment.trim() === ""} onClick={addComment}>
                Add comment</button>
            </div>
          </div>) },
        { id: "owner", label: "Owner", render: () => (
          <div className={s.field}>
            <label htmlFor="gov-owner">Handled by</label>
            <select id="gov-owner" value={l.ownerId}
              onChange={(e) => assign(e.target.value)}>
              {hrPeople(data).map((id) => <option key={id} value={id}>
                {name(id)}, {data.employee(id).role[lang]}</option>)}
            </select>
          </div>) },
      ]} />
  );
}
