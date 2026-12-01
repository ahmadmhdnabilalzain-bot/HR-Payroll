import { useState } from "react";
import b from "../../ui/button.module.css";
import { linkProblem } from "../meeting";
import { Scheduler } from "../panels/Scheduler";
import type { Slot } from "../slots";
import { useRec } from "../useRec";
import { VideoBookLink } from "../../videomeet/VideoBookLink";
import s from "../recruiting.module.css";
import { bookable } from "./slotsView";
import { useSay, type AtsKey } from "./words";

/**
 * Book an interview from the slots screen: a candidate, a round, the
 * panel (from the requisition), a slot from the panel's own schedules
 * and, if there is one, a video-meeting link typed as plain text. The
 * panel is told in the app (a note to each member).
 */
export function SlotBook() {
  const rec = useRec();
  const say = useSay();
  const cands = bookable(rec.data, rec.state);
  const [candId, setCandId] = useState(cands[0]?.cand.id ?? "");
  const [stage, setStage] = useState("");
  const [off, setOff] = useState<string[]>([]);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [link, setLink] = useState("");
  const pick = cands.find((c) => c.cand.id === candId) ?? cands[0];
  if (pick === undefined) {
    return <p className={s.quiet}>{say("slot.noCand")}</p>;
  }
  const round = pick.stages.find((x) => x.name === stage) ??
    pick.stages[0]!;
  const panel = round.panel.map((x) => x.id).filter((id) =>
    !off.includes(id));
  const bad = linkProblem(link);
  const reset = (): void => { setOff([]); setSlot(null); };
  const book = (): void => {
    if (slot === null || panel.length === 0 || bad !== null) return;
    rec.run({ kind: "interview-book", candId: pick.cand.id,
      stageName: round.name, iso: slot.iso, time: slot.time,
      panelIds: panel, meetingLink: link.trim(), notify: true },
    say("slot.done"));
    setSlot(null);
    setLink("");
  };
  return (
    <form className={s.group} aria-labelledby="sb-h" onSubmit={(e) => {
      e.preventDefault(); book(); }}>
      <h2 id="sb-h" className={s.h3}>{say("slot.book")}</h2>
      <div className={s.grid2}>
        <label className={s.field}>{say("slot.cand")}
          <select value={pick.cand.id} onChange={(e) => {
            setCandId(e.target.value); setStage(""); reset(); }}>
            {cands.map((c) => <option key={c.cand.id} value={c.cand.id}>
              {c.cand.name}, {c.req.title}</option>)}
          </select></label>
        <label className={s.field}>{say("slot.round")}
          <select value={round.name} onChange={(e) => {
            setStage(e.target.value); reset(); }}>
            {pick.stages.map((x) => <option key={x.name}>{x.name}</option>)}
          </select></label>
      </div>
      <fieldset className={s.field}>
        <legend>{say("slot.panel")}</legend>
        <div className={s.row}>
          {round.panel.map((m) => (
            <label key={m.id}><input type="checkbox"
              checked={!off.includes(m.id)} onChange={() => {
                setSlot(null);
                setOff(off.includes(m.id) ? off.filter((x) => x !== m.id)
                  : [...off, m.id]); }} /> {m.name}</label>
          ))}
        </div>
      </fieldset>
      {panel.length > 0 && <Scheduler panelIds={panel} picked={slot}
        onPick={setSlot} />}
      <label className={s.field}>{say("slot.link")}
        <input type="url" value={link} dir="ltr" autoComplete="off"
          placeholder="https://" aria-invalid={bad !== null}
          onChange={(e) => setLink(e.target.value)} /></label>
      {bad !== null && <p className={s.warn} role="status">{say(
        `link.${bad}` as AtsKey)}</p>}
      <VideoBookLink id={`rint-${rec.nextSeq}`} onMade={setLink} />
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={slot === null || panel.length === 0 || bad !== null}>
          {say("slot.go")}</button>
      </div>
    </form>
  );
}
