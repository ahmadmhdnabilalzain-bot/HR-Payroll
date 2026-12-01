import { useState } from "react";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { PageHead } from "../../ui/templates";
import { nameOf } from "../log";
import { linkProblem } from "../meeting";
import { hubHref } from "../nav";
import { useRec } from "../useRec";
import { VideoBlock } from "../../videomeet/VideoBlock";
import { useVideo } from "../../videomeet/useVideo";
import s from "../recruiting.module.css";
import { SlotBook } from "./SlotBook";
import { bookedRows, type BookedRow } from "./slotsView";
import { useSay, type AtsKey } from "./words";

/**
 * Interview slots and links (`#/people/recruiting/slots`): HR and the
 * General Manager book an interview with a slot from the panel's own
 * schedules and an optional video-meeting link; everyone who may open
 * an interview sees the booked list with its link. The link is plain
 * text (https only): no meeting is made, nothing is sent.
 */
export function Slots() {
  const rec = useRec();
  const say = useSay();
  const { lang } = useLocale();
  const office = rec.role === "hr" || rec.role === "gm";
  const video = useVideo();
  const rows = bookedRows(rec.data, rec.state);
  return (
    <section className={s.page} aria-labelledby="sl-h">
      <PageHead id="sl-h" title={say("slot.title")} lede={say("slot.lede",
        { date: formatDate(rec.on, lang) })}
        back={{ label: say("back"), href: hubHref() }} />
      {office ? <SlotBook /> : <p className={s.quiet}>{say("slot.office")}
        </p>}
      <div className={s.group}>
        <h2 className={s.h3}>{say("slot.list")}</h2>
        {rows.length === 0 ? <p className={s.quiet}>{say(
          "slot.noneBooked")}</p> : (
          <ul className={s.chain}>
            {rows.map((r) => <Row key={r.iv.id} r={r}
              edit={office && (!video.on || rec.role === "hr")} />)}
          </ul>
        )}
      </div>
    </section>
  );
}

function Row(p: { r: BookedRow; edit: boolean }) {
  const rec = useRec();
  const say = useSay();
  const { lang } = useLocale();
  const { iv, cand } = p.r;
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState(iv.meetingLink);
  const bad = linkProblem(link);
  const save = (to: string): void => {
    rec.run({ kind: "interview-link", interviewId: iv.id, link: to.trim(),
      before: iv.meetingLink }, say(to.trim() === "" ? "slot.linkRemoved"
      : "slot.linkSaved"));
    setOpen(false);
  };
  return (
    <li data-iv={iv.id}>
      <a href={itemHref("rec-interview", iv.id)}>{cand.name}, {iv.stageName}
      </a>
      <span className={s.quiet}>{say("slot.when", { date: formatDate(
        iv.iso, lang), time: iv.time })}; {iv.panelIds.map((x) =>
        nameOf(rec.data, x)).join(", ")}</span>
      {iv.meetingLink === "" ? <span className={s.quiet}>{say(
        "slot.noLink")}</span> : <a href={iv.meetingLink} target="_blank"
        rel="noopener noreferrer" dir="ltr">{say("slot.openLink")}</a>}
      {p.edit && (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          aria-expanded={open} onClick={() => setOpen(!open)}>
          {say("slot.change")}</button>
      )}
      {open && (
        <form className={s.row} onSubmit={(e) => { e.preventDefault();
          if (bad === null) save(link); }}>
          <label className={s.field}>{say("slot.link")}
            <input type="url" value={link} dir="ltr" autoComplete="off"
              placeholder="https://" aria-invalid={bad !== null}
              onChange={(e) => setLink(e.target.value)} /></label>
          {bad !== null && <span className={s.warn} role="status">{say(
            `link.${bad}` as AtsKey)}</span>}
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={bad !== null}>{say("slot.saveLink")}</button>
          {iv.meetingLink !== "" && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => save("")}>{say("slot.removeLink")}</button>
          )}
        </form>
      )}
      <VideoBlock iv={iv} />
    </li>
  );
}
