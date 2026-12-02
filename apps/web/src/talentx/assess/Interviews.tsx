import { useState } from "react";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/kit";
import { mayScore, rightsOf } from "./access";
import { CardsSummary } from "./blocks";
import { CRITERIA, RATINGS, validLink, type Slot } from "./model";
import { MeetingLink, seqOf, useAssess, whenText } from "./parts";
import { slotRows, visible } from "./results";
import { refusal } from "./state";
import { GuideEmpty } from "./GuideEmpty";
import s from "./assess.module.css";

/** `#/talent-assess/interviews`: every slot the seat may see. */
export function Interviews() {
  const a = useAssess();
  const { say, state, data, world } = a;
  const seen = new Set(visible(data, state).map((v) => v.cand.id));
  const rows = world.slots.filter((x) => seen.has(x.candidateId))
    .sort((x, y) => x.startsAt.localeCompare(y.startsAt));
  const hr = state.role === "hr";
  return (
    <div className={t.page}>
      <PageHead title={say("int.title")} lede={say("int.lede")} />
      {hr && <AddSlot />}
      {rows.length === 0 ? <GuideEmpty a="int" /> : (
        <ul className={s.list} aria-label={say("int.title")}>
          {rows.map((slot) => <SlotCard key={slot.id} slot={slot} />)}
        </ul>
      )}
    </div>
  );
}

function SlotCard(p: { slot: Slot }) {
  const a = useAssess();
  const { say, state, data, world, lang, nameOf } = a;
  const slot = p.slot;
  const cand = data.recruiting.candidates().find((c) =>
    c.id === slot.candidateId);
  const row = slotRows(world, slot.candidateId)
    .find((r) => r.slot.id === slot.id)!;
  const edit = state.role === "hr";
  const mine = row.cards.find((c) => c.interviewerId === a.me);
  const mayFile = mayScore(data, state, slot) && mine === undefined;
  const slotSeq = seqOf(slot.id);
  const cand2 = cand === undefined ? slot.candidateId : cand.name;
  const to = `#/talent-assess/candidate/${slot.candidateId}`;
  return (
    <li data-slot={slot.id}>
      <Card container pad="md">
        <div className={s.stack}>
          <SectionHeader title={<a href={to}>{cand2}</a>}
            sub={whenText(slot.startsAt, lang, say)} />
          <p className={s.muted}>{say("int.panel", { names:
            slot.panelIds.map(nameOf).join(", ") })}</p>
          <MeetingLink slot={slot} say={say} />
          {edit && <LinkForm slot={slot} />}
          <SectionHeader level={3} title={say("card.title")} />
          <CardsSummary sum={row.summary} say={say} lang={lang}
            nameOf={nameOf} />
          {mine !== undefined && <p className={s.muted}>
            {say("card.once")}</p>}
          {mayFile && <CardForm slot={slot} />}
          {mine !== undefined && seqOf(mine.id) !== null &&
            a.canUndo(seqOf(mine.id)!) && (
            <Button variant="quiet" size="s"
              onClick={() => a.takeBack(seqOf(mine.id)!)}>
              {say("undo.last")}</Button>)}
          {slotSeq !== null && a.canUndo(slotSeq) && (
            <Button variant="quiet" size="s"
              onClick={() => a.takeBack(slotSeq)}>
              {say("undo.last")}</Button>)}
        </div>
      </Card>
    </li>
  );
}

function LinkForm(p: { slot: Slot }) {
  const { say, run } = useAssess();
  const [v, setV] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const save = (): void => {
    if (validLink(v) === null) return setErr(say("link.bad"));
    if (v.trim() === p.slot.link) return setErr(say("link.same"));
    setErr(null);
    if (run({ kind: "link", slotId: p.slot.id, link: v.trim() },
      "link.saved")) setV("");
  };
  return (
    <div className={s.row}>
      <label className={s.field}>{say("link.field")}
        <input className={`${s.input} ${s.wide}`} value={v} inputMode="url"
          dir="ltr" onChange={(e) => setV(e.target.value)} /></label>
      <Button onClick={save}>{say("link.save")}</Button>
      {err !== null && <p className={s.error} role="alert">{err}</p>}
    </div>
  );
}

function CardForm(p: { slot: Slot }) {
  const { say, me, lang, run } = useAssess();
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [err, setErr] = useState(false);
  const submit = (): void => {
    const ok = run({ kind: "card", slotId: p.slot.id, interviewerId: me,
      ratings, notes: Object.fromEntries(Object.entries(notes)
        .filter(([, v]) => v.trim() !== "")) }, "card.done");
    setErr(!ok);
  };
  return (
    <Card variant="flat" container pad="md">
      <div className={s.stack}>
        {CRITERIA.map((k) => (
          <div key={k.id} className={s.row}>
            <label className={s.field}>
              {say("card.rate", { criterion: k[lang] })}
              <select className={s.select} value={ratings[k.id] ?? ""}
                onChange={(e) => setRatings({ ...ratings,
                  [k.id]: Number(e.target.value) })}>
                <option value="" disabled>-</option>
                {RATINGS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select></label>
            <label className={s.field}>
              {say("card.note", { criterion: k[lang] })}
              <input className={`${s.input} ${s.wide}`} value={notes[k.id] ??
                ""} onChange={(e) => setNotes({ ...notes,
                [k.id]: e.target.value })} /></label>
          </div>))}
        <div className={s.row}>
          <Button variant="primary" onClick={submit}>
            {say("card.submit")}</Button>
          {err && <p className={s.error} role="alert">{say("card.bad")}</p>}
        </div>
      </div>
    </Card>
  );
}

function AddSlot() {
  const a = useAssess();
  const { say, data, state, run, nameOf } = a;
  const [cand, setCand] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [link, setLink] = useState("");
  const [panel, setPanel] = useState<string[]>([]);
  const [err, setErr] = useState(false);
  const cands = visible(data, state).map((v) => v.cand);
  const op = { kind: "slot" as const, candidateId: cand,
    startsAt: `${date}T${time}`, link: link.trim(), panelIds: panel };
  const add = (): void => {
    const bad = refusal(state, op, a.me, state.role) !== null;
    setErr(bad);
    if (!bad && run(op, "add.done")) {
      setCand(""); setDate(""); setTime(""); setLink(""); setPanel([]);
    }
  };
  return (
    <Card as="section" ariaLabel={say("add.title")} container pad="md">
      <div className={s.stack}>
        <SectionHeader title={say("add.title")} />
        <div className={s.row}>
          <label className={s.field}>{say("add.cand")}
            <select className={s.select} value={cand}
              onChange={(e) => setCand(e.target.value)}>
              <option value="" disabled>-</option>
              {cands.map((c) => <option key={c.id} value={c.id}>
                {c.name}</option>)}
            </select></label>
          <label className={s.field}>{say("add.date")}
            <input className={s.input} type="date" value={date}
              onChange={(e) => setDate(e.target.value)} /></label>
          <label className={s.field}>{say("add.time")}
            <input className={s.input} type="time" value={time}
              onChange={(e) => setTime(e.target.value)} /></label>
          <label className={s.field}>{say("link.field")}
            <input className={`${s.input} ${s.wide}`} value={link} dir="ltr"
              inputMode="url" onChange={(e) => setLink(e.target.value)} />
          </label>
        </div>
        <fieldset className={s.panel}>
          <legend className={s.muted}>{say("add.panel")}</legend>
          {data.employees().map((e) => (
            <label key={e.id} className={s.choice}>
              <input type="checkbox" checked={panel.includes(e.id)}
                onChange={(ev) => setPanel(ev.target.checked
                  ? [...panel, e.id] : panel.filter((x) => x !== e.id))} />
              {nameOf(e.id)}</label>))}
        </fieldset>
        <div className={s.row}>
          <Button variant="primary" onClick={add}>{say("add.go")}</Button>
          {err && <p className={s.error} role="alert">{say("add.bad")}</p>}
        </div>
      </div>
    </Card>
  );
}
