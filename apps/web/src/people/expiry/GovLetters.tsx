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
import { Card } from "../../ui/kit";
import { CountTiles } from "./CountTiles";
import { CalendarCheck, FolderOpen, OctagonAlert } from "../../ui/kit/icons";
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
  const { lang, t } = useLocale();
  if (state.role === "gm") {
    return (
      <div className={s.frame}>
        <PageHead title={t("swPeopleRest.govTitle")}
          lede={t("swPeopleRest.govGmLede")} />
        <p className={s.line}>{t("swPeopleRest.expHrHandling")}{" "}
          <strong>{hrHandling(data, state)}</strong></p>
        <PageFoot />
      </div>
    );
  }
  const rows = governmentLetters(data, state);
  const n = governmentLetterCounts(data, state);
  const words = data.expiry.govStatusWord;
  return (
    <Card pad="sm">
      <FilterList title={t("swPeopleRest.govTitle")}
        lede={t("swPeopleRest.govLede")}
        rows={rows} rowKey={(l) => l.id}
        searchText={(l) => `${l.authority} ${l.subject} ${l.reference}`}
        searchPlaceholder={t("swPeopleRest.govSearch")}
        meta={<CountTiles label={t("swPeopleRest.expCountsAria")} items={[
          { label: t("swPeopleRest.expOpen"), value: n.open,
            icon: FolderOpen, tone: "info" },
          { label: t("swPeopleRest.govOverdue"), value: n.overdue,
            icon: OctagonAlert, tone: "critical" },
          { label: t("swPeopleRest.govDueToday"), value: n.dueToday,
            icon: CalendarCheck, tone: "attention" },
        ]} />}
        segments={[
          { id: "open", label: t("swPeopleRest.expOpen"),
            match: (l) => l.status === "new" ||
            l.status === "in-progress" },
          { id: "replied", label: t("swPeopleRest.govReplied"), match: (l) =>
            l.status === "replied" },
          { id: "closed", label: t("swPeopleRest.govClosed"), match: (l) =>
            l.status === "closed" },
          { id: "all", label: t("swPeopleRest.govAll"), match: () => true },
        ]}
        rowHref={(l) => itemHref("gov-letter", l.id)}
        columns={[
          { key: "sub", label: t("swPeopleRest.govColLetter"), render: (l) => (
            <span>{l.subject}<span className={s.meta}>{" "}· {l.authority}
            </span></span>) },
          { key: "due", label: t("swPeopleRest.govColReplyDue"),
            render: (l) => (
            <span>{dayText(l.dueOn, lang)}<span className={s.meta}>
              {" "}· {l.dueWords}</span></span>) },
          { key: "own", label: t("swPeopleRest.govColOwner"), render: (l) =>
            data.employee(l.ownerId).name[lang] },
          { key: "st", label: t("swPeopleRest.expColStatus"), render: (l) =>
            <GovPill l={l} words={words} /> },
        ]}
        empty={t("swPeopleRest.govEmpty")} />
    </Card>
  );
}

/**
 * SEAM (pdf1): the draft reply as a letter on letterhead. Today it is
 * the shared `Paper` template (prints alone); when the shared PDF
 * generator lands in src/pdf/, its download goes beside it.
 */
function ReplyLetter(p: { l: GovView; text: string; by: string }) {
  const { data } = useDemo();
  const { lang, t } = useLocale();
  return (
    <Paper label={t("swPeopleRest.govColLetter")}
      company={data.companyName[lang]}
      title={t("swPeopleRest.govRe", { subject: p.l.subject })}
        reference={p.l.reference}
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
  const { lang, t } = useLocale();
  const toast = useToast();
  const l = governmentLetters(data, state).find((x) => x.id === p.id);
  const [comment, setComment] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  if (l === undefined || !isHr(seatOf(state))) {
    return <NotFound what="letter" back={t("swPeopleRest.govTitle")}
      href={LIST} />;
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
    toast.show(t("swPeopleRest.govMarked",
      { status: words[to].toLowerCase() }),
      () => dispatch({ type: "gov-status", id: l.id, status: prev }));
  };
  const saveReply = (text: string): void => {
    const prev = state.govReplies[l.id];
    dispatch({ type: "gov-reply", reply: { letterId: l.id, text, by: me,
      role: state.role, on } });
    setReply(null);
    toast.show(t("swPeopleRest.govReplyDrafted"),
      () => dispatch(prev === undefined
      ? { type: "gov-unreply", letterId: l.id }
      : { type: "gov-reply", reply: prev }));
  };
  const addComment = (): void => {
    const text = comment.trim();
    if (text === "") return;
    dispatch({ type: "gov-comment", draft: { letterId: l.id, text, by: me,
      role: state.role, on } });
    setComment("");
    toast.show(t("swPeopleRest.govCommentAdded"));
  };
  const assign = (to: string): void => {
    const prev = state.govOwner[l.id] ?? null;
    dispatch({ type: "gov-assign", id: l.id, ownerId: to });
    toast.show(t("swPeopleRest.govHandedToast", { name: name(to) }),
      () => dispatch({
      type: "gov-assign", id: l.id, ownerId: prev }));
  };
  const history = [{ when: when(l.receivedOn),
    what: t("swPeopleRest.govHistReceived",
    { authority: l.authority }) }, ...l.comments.map((c) => ({ when: when(c.on),
    what: `${name(c.byId)}: ${c.text}` })),
  ...(l.reply === null ? [] : [{ when: when(l.reply.on),
    what: t("swPeopleRest.govHistDrafted",
      { name: name(l.reply.by) }) }]),
  ...(l.repliedOn === null ? [] : [{ when: when(l.repliedOn),
    what: t("swPeopleRest.govReplied") }]),
  ...(state.govOwner[l.id] === undefined ? [] : [{ when: when(on),
    what: t("swPeopleRest.govHistHanded",
      { name: name(l.ownerId) }) }]),
  ...(state.govStatus[l.id] === undefined ? [] : [{ when: when(on),
    what: t("swPeopleRest.govHistMarked",
      { status: words[l.status].toLowerCase() }) }])];
  return (
    <RecordTabs title={l.subject} lede={l.authority}
      back={{ label: t("swPeopleRest.govTitle"), href: LIST }}
      status={{ word: l.overdue ? t("swPeopleRest.govStatusOverdue",
        { status: words[l.status] }) : words[l.status], tone: l.overdue ? "stop"
        : TONE[l.status] ?? "neutral" }}
      stats={[{ label: t("swPeopleRest.govColReplyDue"),
        value: when(l.dueOn) },
        { label: t("swPeopleRest.govStatWhen"), value: l.dueWords }]}
      next={next === undefined ? t("swPeopleRest.govNextNone")
        : next === "in-progress" ? t("swPeopleRest.govNextStart")
          : next === "replied" ? t("swPeopleRest.govNextReply")
            : t("swPeopleRest.govNextClose")}
      {...(next === undefined ? {} : { actions: (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => setStatus(next)}>
          {next === "in-progress" ? t("swPeopleRest.govBtnStart")
            : next === "replied" ? t("swPeopleRest.govBtnReplied")
              : t("swPeopleRest.govBtnClose")}</button>) })}
      history={history}
      tabs={[
        { id: "letter", label: t("swPeopleRest.govColLetter"), render: () => (
          <div className={s.field}>
            <p className={s.line}>{l.summary}</p>
            <ol className={s.asks}>{l.asks.map((x) => <li key={x}>{x}</li>)}
            </ol>
            <ul className={s.chips}
              aria-label={t("swPeopleRest.govAttachments")}>
              {l.attachments.map((f) => (
                <li key={f.name} className={s.chip}>
                  <OpenDocument kind="gov-letter" subject={l.id}>
                    {f.name}</OpenDocument> · {f.size}</li>
              ))}
            </ul>
            <KeyValues items={[
              { label: t("swPeopleRest.govReference"), value: l.reference },
              { label: t("swPeopleRest.govReceived"),
                value: when(l.receivedOn) },
              { label: t("swPeopleRest.govAbout"), value: l.employeeId === null
                ? t("swPeopleRest.govCompany") : name(l.employeeId) },
            ]} />
          </div>) },
        { id: "reply", label: t("swPeopleRest.govTabReply"),
          render: () => reply !== null ? (
          <div className={s.field}>
            <label htmlFor="gov-reply">{t("swPeopleRest.govTabReply")}</label>
            <textarea id="gov-reply" value={reply}
              onChange={(e) => setReply(e.target.value)} />
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => saveReply(reply)}>{t(
                  "swPeopleRest.govSaveDraft")}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setReply(null)}>{t(
                  "swPeopleRest.cancel")}</button>
            </div>
          </div>) : (
          <div className={s.field}>
            {l.reply !== null && <ReplyLetter l={l} text={l.reply.text}
              by={l.reply.by} />}
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setReply(l.reply?.text ?? draftOf(l))}>
                {l.reply === null ? t("swPeopleRest.govTabReply")
                  : t("swPeopleRest.govEditReply")}</button>
            </div>
          </div>) },
        { id: "comments", label: t("swPeopleRest.govTabComments"),
          render: () => (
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
                    {t("swPeopleRest.revRemove")}</button>}
                </li>
              ))}
            </ul>
            <label htmlFor="gov-comment">{t(
              "swPeopleRest.govAddCommentLabel")}</label>
            <textarea id="gov-comment" value={comment}
              onChange={(e) => setComment(e.target.value)} />
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                disabled={comment.trim() === ""} onClick={addComment}>
                {t("swPeopleRest.govAddComment")}</button>
            </div>
          </div>) },
        { id: "owner", label: t("swPeopleRest.govColOwner"), render: () => (
          <div className={s.field}>
            <label htmlFor="gov-owner">{t("swPeopleRest.govHandledBy")}</label>
            <select id="gov-owner" value={l.ownerId}
              onChange={(e) => assign(e.target.value)}>
              {hrPeople(data).map((id) => <option key={id} value={id}>
                {name(id)}, {data.employee(id).role[lang]}</option>)}
            </select>
          </div>) },
      ]} />
  );
}
