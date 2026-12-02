import type { EmiratiGroup, Tri } from "@payroll/engine";
import { useState } from "react";
import { Closed } from "../intel/workforce/parts";
import { Nav } from "../intel/workforce/Nav";
import s from "../intel/workforce/intel.module.css";
import b from "../ui/button.module.css";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { PageHead } from "../ui/templates";
import { dayText } from "../intel/workforce/dates";
import { sitesOf, type PersonRec } from "./model";
import type { CountPatch, Pending } from "./state";
import { useEmirati } from "./useEmirati";
import { emirateName, EMIRATE_CODES } from "./data";
import type { Say, WordKey } from "./words";

const TRI: Tri[] = ["unknown", "yes", "no"];
const TRI_WORD: Record<Tri, WordKey> = { yes: "tri.yes", no: "tri.no",
  unknown: "tri.unknown" };
const GROUPS: EmiratiGroup[] = ["emirati", "gcc", "other"];
const GROUP_WORD: Record<EmiratiGroup, WordKey> = { emirati: "g.emirati",
  gcc: "g.gcc", other: "g.other" };

const skilledWord = (x: boolean | null): WordKey =>
  x === null ? "sk.unknown" : x ? "sk.yes" : "sk.no";
const skilledValue = (x: boolean | null): string =>
  x === null ? "unknown" : x ? "yes" : "no";
const skilledOf = (v: string): boolean | null =>
  v === "unknown" ? null : v === "yes";

/** What a change would do, in words, for the waiting list. */
function patchText(p: CountPatch, say: Say): string {
  const parts: string[] = [];
  if (p.group !== undefined) parts.push(`${say("c.group")}: ${
    say(GROUP_WORD[p.group])}`);
  if (p.skilled !== undefined) parts.push(`${say("c.skilled")}: ${
    say(skilledWord(p.skilled))}`);
  if (p.permit !== undefined) parts.push(`${say("c.permit")}: ${
    say(TRI_WORD[p.permit])}`);
  if (p.wps !== undefined) parts.push(`${say("c.wps")}: ${
    say(TRI_WORD[p.wps])}`);
  if (p.pension !== undefined) parts.push(`${say("c.pension")}: ${
    say(TRI_WORD[p.pension])}`);
  return parts.join("; ");
}

function Editor(p: { rec: PersonRec; onClose: () => void }) {
  const e = useEmirati();
  const r = p.rec;
  const [group, setGroup] = useState<EmiratiGroup>(r.group);
  const [skilled, setSkilled] = useState(skilledValue(r.skilled));
  const [why, setWhy] = useState(r.skilledSeeded ? "" : r.skilledReason);
  const [permit, setPermit] = useState<Tri>(r.permit);
  const [wps, setWps] = useState<Tri>(r.wps);
  const [pension, setPension] = useState<Tri>(r.pension);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const send = (): void => {
    const patch: CountPatch = {};
    if (group !== r.group) patch.group = group;
    if (skilledOf(skilled) !== r.skilled ||
      (why.trim() !== "" && why.trim() !== r.skilledReason)) {
      patch.skilled = skilledOf(skilled);
      patch.skilledReason = why.trim();
    }
    if (permit !== r.permit) patch.permit = permit;
    if (wps !== r.wps) patch.wps = wps;
    if (pension !== r.pension) patch.pension = pension;
    if (Object.keys(patch).length === 0) return setMsg(e.say("rec.sameAsNow"));
    if (reason.trim() === "") return setMsg(e.say("rec.reason"));
    e.run({ op: "propose", personId: r.id, patch, reason, by: e.actor,
      on: e.asOf }, "toast.proposed");
    p.onClose();
  };
  const tri = (label: WordKey, v: Tri, set: (x: Tri) => void) => (
    <label className={s.field}><span>{e.say(label)}</span>
      <select className={s.input} value={v}
        onChange={(ev) => set(ev.target.value as Tri)}>
        {TRI.map((t) => <option key={t} value={t}>{e.say(TRI_WORD[t])}
        </option>)}</select></label>);
  return (
    <div className={s.card} data-editor={r.id}>
      <h3 className={s.cardTitle}>{r.name}</h3>
      <div className={s.row}>
        <label className={s.field}><span>{e.say("rec.nationality")}</span>
          <select className={s.input} value={group}
            onChange={(ev) => setGroup(ev.target.value as EmiratiGroup)}>
            {GROUPS.map((g) => <option key={g} value={g}>
              {e.say(GROUP_WORD[g])}</option>)}</select></label>
        <label className={s.field}><span>{e.say("c.skilled")}</span>
          <select className={s.input} value={skilled}
            onChange={(ev) => setSkilled(ev.target.value)}>
            {["unknown", "yes", "no"].map((v) => <option key={v} value={v}>
              {e.say(skilledWord(skilledOf(v)))}</option>)}</select></label>
        <label className={s.field}><span>{e.say("rec.skilledWhy")}</span>
          <input className={s.input} value={why}
            onChange={(ev) => setWhy(ev.target.value)} /></label>
      </div>
      <div className={s.row}>
        {tri("c.permit", permit, setPermit)}
        {tri("c.wps", wps, setWps)}
        {tri("c.pension", pension, setPension)}
      </div>
      <label className={s.field}><span>{e.say("rec.reason")}</span>
        <input className={s.input} value={reason}
          onChange={(ev) => setReason(ev.target.value)} /></label>
      {msg !== "" && <p className={s.warn} role="alert">{msg}</p>}
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={send}>{e.say("rec.propose")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={p.onClose}>{e.say("rec.cancel")}</button>
      </div>
    </div>
  );
}

function NoteCell(p: { rec: PersonRec; edit: boolean }) {
  const e = useEmirati();
  const [v, setV] = useState(p.rec.note);
  if (!p.edit) return <span>{p.rec.note}</span>;
  return (
    <span className={s.row}>
      <input className={s.input} aria-label={`${e.say("rec.noteLabel")}: ${
        p.rec.name}`} value={v} onChange={(ev) => setV(ev.target.value)} />
      <button type="button" className={`${b.btn} ${b.secondary}`}
        disabled={v === p.rec.note} onClick={() => e.run({ op: "note",
          personId: p.rec.id, note: v }, "toast.saved")}>
        {e.say("rec.saveNote")}</button>
    </span>
  );
}

function PendingRow(p: { x: Pending }) {
  const e = useEmirati();
  const x = p.x;
  const mine = x.by === e.actor;
  return (
    <li className={s.item} data-pending={x.id}>
      <span>
        <strong>{e.nameOf(x.personId)}</strong>{" "}
        {e.say("pend.line", { who: e.nameOf(x.by), on: dayText(x.on),
          what: patchText(x.patch, e.say) })}
        <br /><span className={s.muted}>{e.say("pend.why",
          { reason: x.reason })}</span>
      </span>
      <span className={s.row}>
        {e.signs && !mine && (<>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => e.run({ op: "signoff", id: x.id, by: e.actor,
              on: e.asOf }, "toast.signed")}>{e.say("pend.sign")}</button>
          <DeclineControl label={e.say("pend.decline")}
            title={e.say("pend.decline")} submitLabel={e.say("pend.decline")}
            className={`${b.btn} ${b.secondary}`}
            onDecline={(why) => e.run({ op: "decline", id: x.id,
              by: e.actor, on: e.asOf, reason: why }, "toast.declined")} />
          </>)}
        {mine && e.hr && (<>
          <span className={s.muted}>{e.say("pend.own")}</span>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => e.run({ op: "withdraw", id: x.id, by: e.actor },
              "toast.withdrawn")}>{e.say("pend.withdraw")}</button></>)}
      </span>
    </li>
  );
}

function History(p: { items: Pending[] }) {
  const e = useEmirati();
  if (p.items.length === 0) return null;
  return (
    <details>
      <summary className={s.muted}>{e.say("pend.hist")}</summary>
      <ul className={s.list}>
        {p.items.map((x) => (
          <li key={x.id} className={s.item}>
            <span>{e.nameOf(x.personId)}: {patchText(x.patch, e.say)}
            </span>
            <span className={s.muted}>
              {x.status === "signed-off" ? e.say("pend.signed",
                { who: e.nameOf(x.decidedBy ?? "") })
                : x.status === "declined" ? e.say("pend.declined",
                  { who: e.nameOf(x.decidedBy ?? "") })
                  : e.say("pend.withdrawn")}</span>
            <DeclineReason className={s.muted} reason={x.status ===
              "declined" ? x.declineReason ?? null : null} />
          </li>))}
      </ul>
    </details>
  );
}

function Company() {
  const e = useEmirati();
  const co = e.em.company;
  const sites = sitesOf(e.seed.people);
  const [note, setNote] = useState(co.regimeNote);
  const [on, setOn] = useState(co.notifiedOn);
  const tri = (label: WordKey, v: Tri, set: (x: Tri) => void) => (
    <label className={s.field}><span>{e.say(label)}</span>
      <select className={s.input} value={v} disabled={!e.hr}
        onChange={(ev) => set(ev.target.value as Tri)}>
        {TRI.map((t) => <option key={t} value={t}>{e.say(TRI_WORD[t])}
        </option>)}</select></label>);
  return (
    <div className={s.card} aria-labelledby="co-h">
      <h2 id="co-h" className={s.h2}>{e.say("rec.company")}</h2>
      <div className={s.row}>
        {tri("co.notified", co.notified, (v) => e.run({ op: "company",
          patch: { notified: v } }, "toast.saved"))}
        <label className={s.field}><span>{e.say("co.notifiedOn")}</span>
          <input className={s.input} type="date" value={on}
            disabled={!e.hr} onChange={(ev) => setOn(ev.target.value)}
            onBlur={() => on !== co.notifiedOn && e.run({ op: "company",
              patch: { notifiedOn: on } }, "toast.saved")} /></label>
        {tri("co.activity", co.activityListed, (v) => e.run({
          op: "company", patch: { activityListed: v } }, "toast.saved"))}
      </div>
      <label className={s.check}><input type="checkbox"
        checked={co.regimeConfirmed} disabled={!e.hr}
        onChange={(ev) => e.run({ op: "company", patch: {
          regimeConfirmed: ev.target.checked } }, "toast.saved")} />
        {e.say("co.regime")}</label>
      <label className={s.field}><span>{e.say("co.regimeNote")}</span>
        <input className={s.input} value={note} disabled={!e.hr}
          onChange={(ev) => setNote(ev.target.value)}
          onBlur={() => note !== co.regimeNote && e.run({ op: "company",
            patch: { regimeNote: note } }, "toast.saved")} /></label>
      <div className={s.row}>
        {sites.map((x) => (
          <label key={x.key} className={s.field}>
            <span>{e.say("co.emirate", { site: x.text })}</span>
            <select className={s.input} disabled={!e.hr}
              value={co.emirates[x.key] ?? ""}
              onChange={(ev) => e.run({ op: "emirate", site: x.key,
                code: ev.target.value }, "toast.saved")}>
              <option value="">{e.say("co.emirateUnset")}</option>
              {EMIRATE_CODES.map((c) => <option key={c} value={c}>
                {emirateName(c, e.lang)}</option>)}</select></label>))}
      </div>
    </div>
  );
}

/** `#/intel/emirati-records`. */
export function Records() {
  const e = useEmirati();
  const [open, setOpen] = useState("");
  if (!e.state.intel.flags["intel.emiratisation"]) return <Closed off />;
  if (!e.office) return <Closed off={false} />;
  const waiting = e.em.pending.filter((x) => x.status === "open");
  const done = e.em.pending.filter((x) => x.status !== "open");
  return (
    <section className={s.page} aria-labelledby="rec-h">
      <PageHead id="rec-h" title={e.say("rec.title")}
        lede={e.say("rec.lede")} />
      <Nav current="emirati-records" />
      <Company />
      <div className={s.card} aria-labelledby="pend-h"
        {...(waiting.length === 0 && done.length === 0
          ? { "data-static": "" } : {})}>
        <h2 id="pend-h" className={s.h2}>{e.say("pend.title")}</h2>
        {waiting.length === 0
          ? <p className={s.muted}>{e.say("pend.none")}</p>
          : <ul className={s.list}>
            {waiting.map((x) => <PendingRow key={x.id} x={x} />)}</ul>}
        <History items={done} />
      </div>
      <div className={s.section}>
        <h2 className={s.h2}>{e.say("rec.people")}</h2>
        <div className={s.tableWrap}>
          <table className={s.table} data-records="">
            <caption className="visually-hidden">{e.say("rec.people")}
            </caption>
            <thead><tr>
              {(["c.person", "c.group", "c.skilled", "c.permit", "c.wps",
                "c.pension", "c.nafis", "c.note"] as WordKey[]).map((k) =>
                <th key={k} scope="col">{e.say(k)}</th>)}
              <th scope="col"><span className="visually-hidden">
                {e.say("rec.edit")}</span></th></tr></thead>
            <tbody>
              {e.recs.map((r) => (
                <tr key={r.id} data-person={r.id}>
                  <th scope="row">{r.name}{r.edited && (
                    <span className={s.mark}>{e.say("rec.edited")}</span>)}
                  </th>
                  <td>{e.say(GROUP_WORD[r.group])}</td>
                  <td>{e.say(skilledWord(r.skilled))}<br />
                    <span className={s.muted}>{r.skilledSeeded
                      ? e.say("sk.seed") : r.skilledReason}</span></td>
                  <td>{e.say(TRI_WORD[r.permit])}</td>
                  <td>{e.say(TRI_WORD[r.wps])}</td>
                  <td>{e.say(TRI_WORD[r.pension])}</td>
                  <td>{r.group === "emirati" ? e.say(TRI_WORD[
                    r.nafis.enrolled]) : "-"}</td>
                  <td><NoteCell rec={r} edit={e.hr} /></td>
                  <td>{e.hr && (
                    <button type="button" className={`${b.btn} ${
                      b.secondary}`} aria-label={`${e.say("rec.edit")}: ${
                      r.name}`}
                    onClick={() => setOpen(open === r.id ? "" : r.id)}>
                      {e.say("rec.edit")}</button>)}</td>
                </tr>))}
            </tbody>
          </table>
        </div>
        {open !== "" && e.hr && (
          <Editor key={open} rec={e.recs.find((r) => r.id === open)!}
            onClose={() => setOpen("")} />)}
      </div>
    </section>
  );
}
