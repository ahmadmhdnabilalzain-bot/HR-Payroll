import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import { ScheduleOneOne } from "../../meetings/ScheduleOneOne";
import b from "../../ui/button.module.css";
import { mayAct } from "./access";
import { checkClash } from "./clash";
import { briefFor, heldList, managerOf, mayBrief, privateNotes, sharedView }
  from "./oneone";
import { addDaysIso, clashRulesOf, type Ctx } from "./source";
import {
  Avatar, Card, SectionHeader, StatusChip,
} from "../../ui/kit";
import { Empty } from "../../ui/templates";
import { Basis, ClashNotes, NotAvailable, Page, useAct, useOps }
  from "./ui";
import s from "./ops.module.css";

/**
 * `#/intel/one-on-one` and `#/intel/one-on-one/<person>`. The person's
 * own page shows only the shared agenda, the date and the agreed
 * actions. The brief and the private notes open only for the line
 * manager (oneone.ts cuts them before anything is drawn).
 */
export function OneOnOnePage(p: { id?: string }) {
  const c = useOps();
  const { t } = useLocale();
  if (p.id !== undefined && p.id !== c.viewer.me) {
    return mayBrief(c, p.id) ? <Brief id={p.id} /> : <NotAvailable />;
  }
  const reports = c.staff.filter((x) => managerOf(c, x.id) === c.viewer.me);
  const mine = managerOf(c, c.viewer.me);
  const office = c.viewer.role === "hr" || c.viewer.role === "gm";
  return (
    <Page id="intel-oo" title={t("swIntelOps.ooTitle")}
      state={{ word: reports.length > 0
        ? t("swW2B.ooInTeam", { n: String(reports.length) })
        : mine !== null ? t("swIntelOps.ooWithManager")
          : t("swW2B.ooNothingToPrepare") }}
      lede={t("swIntelOps.ooLede")}>
      {reports.length > 0 && (
        <Card as="section" labelledBy="oo-team" container>
          <SectionHeader level={2} id="oo-team"
            title={t("swIntelOps.ooTeam")} />
          <ul className={s.list}>
            {reports.map((r) => {
              const v = sharedView(c, c.viewer.me, r.id);
              return (
                <Card as="li" variant="flat" pad="md" container
                  className={s.stack} key={r.id}>
                  <div className={s.cardHead}>
                    <div className={s.personHead}>
                      <Avatar id={r.id} name={r.name.en} size={32} />
                      <SectionHeader level={3} title={r.name.en} />
                    </div>
                    <span className={s.meta}>{v.date === null
                      ? t("swW2B.ooDateToSet") : v.time === null
                        ? t("swIntelOps.ooNext", { date: v.date })
                        : t("swIntelOps.ooNextAt",
                          { date: v.date, time: v.time })}</span>
                  </div>
                  <a className={`${b.btn} ${b.secondary}`}
                    href={hrefOf("intel", "one-on-one", r.id)}>
                    {t("swIntelOps.ooPrepare")}</a>
                  <ScheduleOneOne personId={r.id} />
                </Card>);
            })}
          </ul>
        </Card>)}
      {mine !== null && <Mine managerId={mine} />}
      {office && <Held />}
      <Basis>{t("swIntelOps.ooBasis")}</Basis>
    </Page>
  );
}

function Held() {
  const c = useOps();
  const { t } = useLocale();
  const rows = heldList(c);
  return (
    <Card as="section" labelledBy="oo-held" informational>
      <SectionHeader level={2} id="oo-held"
        title={t("swIntelOps.ooHeldTitle")} />
      <p className={s.muted}>{t("swIntelOps.ooHeldNote")}</p>
      <ul className={s.list}>
        {rows.map((m) => (
          <li key={m.id} className={s.cardHead}>
            <span>{t("swIntelOps.ooHeldRow", { manager: c.name(m.managerId),
              employee: c.name(m.employeeId) })}</span>
            <span className={s.meta}>{m.on}</span>
          </li>))}
        {rows.length === 0 && (
          <li className={s.muted}>{t("swIntelOps.cmnNoneYet")}</li>)}
      </ul>
    </Card>
  );
}

function Mine(p: { managerId: string }) {
  const c = useOps();
  const { t } = useLocale();
  return (
    <Card as="section" labelledBy="oo-mine" container>
      <SectionHeader level={2} id="oo-mine"
        title={t("swIntelOps.ooWithManager")} />
      <Shared c={c} managerId={p.managerId} employeeId={c.viewer.me} />
    </Card>
  );
}

/** The shared half: date, agenda (anyone adds), agreed actions. */
function Shared(p: { c: Ctx; managerId: string; employeeId: string }) {
  const act = useAct();
  const { t } = useLocale();
  const [text, setText] = useState("");
  const v = sharedView(p.c, p.managerId, p.employeeId);
  const can = mayAct(p.c.viewer);
  const add = (): void => {
    act.log({ kind: "oo-agenda", meetingId: v.id, text: text.trim() },
      t("swIntelOps.ooAgendaAdded"));
    setText("");
  };
  return (
    <div className={s.section}>
      {v.date === null ? <Empty compact
        title={t("swIntelOps.ooNoDateShort")} /> : (
        <p>{v.time === null ? t("swIntelOps.ooNextMeeting", { date: v.date,
          manager: p.c.name(p.managerId), employee: p.c.name(p.employeeId) })
          : t("swIntelOps.ooNextMeetingAt", { date: v.date, time: v.time,
            manager: p.c.name(p.managerId),
            employee: p.c.name(p.employeeId) })}</p>)}
      <SectionHeader level={3} title={t("swIntelOps.ooAgenda")} />
      <ul className={s.list} aria-label={t("swIntelOps.ooAgendaAria")}>
        {v.carried.map((q) => (
          <li key={q}>{q} <StatusChip tone="attention">
            {t("swIntelOps.ooOpenLast")}</StatusChip></li>))}
        {v.agenda.map((a) => (
          <li key={a.seq}>{a.text}{" "}
            <span className={s.meta}>{t("swIntelOps.ooAddedBy",
              { name: p.c.name(a.by) })}</span></li>))}
        {v.carried.length + v.agenda.length === 0 && (
          <li className={s.muted}>{t("swIntelOps.ooAgendaEmpty")}</li>)}
      </ul>
      {can && (
        <div className={s.row}>
          <label className={s.field}>
            <span>{t("swIntelOps.ooAddTopicLabel")}</span>
            <input className={s.input} value={text}
              onChange={(e) => setText(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={text.trim() === ""} onClick={add}>
            {t("swIntelOps.ooAddTopicBtn")}</button>
        </div>)}
      <SectionHeader level={3} title={t("swIntelOps.ooActions")} />
      <ul className={s.list} aria-label={t("swIntelOps.ooActions")}>
        {v.actions.map((a) => (
          <li key={a.seq}>{a.text}{" "}
            <span className={s.meta}>{t(a.done ? "swIntelOps.ooActionMetaDone"
              : "swIntelOps.ooActionMeta", { owner: p.c.name(a.ownerId),
              due: a.due })}</span></li>))}
        {v.actions.length === 0 && (
          <li className={s.muted}>{t("swIntelOps.cmnNoneYet")}</li>)}
      </ul>
    </div>
  );
}

function Brief(p: { id: string }) {
  const c = useOps();
  const act = useAct();
  const { t } = useLocale();
  const brief = briefFor(c, p.id);
  const me = c.viewer.me;
  const v = sharedView(c, me, p.id);
  const notes = privateNotes(c, me, p.id);
  const [date, setDate] = useState(v.date ?? "");
  const [time, setTime] = useState(v.time ?? "10:00");
  const [note, setNote] = useState("");
  const [todo, setTodo] = useState("");
  const [owner, setOwner] = useState(p.id);
  const [due, setDue] = useState(addDaysIso(c.asOf, 7));
  if (brief === null) return <NotAvailable />;
  const warn = date === "" ? [] : checkClash({ date, start: time,
    end: time === "" ? undefined : addMinutes(time, 30), kind: "meeting",
    who: [me, p.id] }, clashRulesOf(c));
  return (
    <Page id="intel-brief"
      title={t("swIntelOps.ooBriefTitle", { name: c.name(p.id) })}
      lede={t("swIntelOps.ooBriefLede")}
      back={{ label: t("swIntelOps.ooTitle"),
        href: hrefOf("intel", "one-on-one") }}>
      <Card as="section" labelledBy="br-when" container>
        <SectionHeader level={2} id="br-when" title={t("swIntelOps.cmnDate")} />
        <div className={s.row}>
          <label className={s.field}><span>{t("swIntelOps.cmnDate")}</span>
            <input type="date" className={s.input} value={date}
              onChange={(e) => setDate(e.target.value)} /></label>
          <label className={s.field}><span>{t("swIntelOps.ooTime")}</span>
            <input type="time" className={s.input} value={time}
              onChange={(e) => setTime(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={date === ""} onClick={() => act.log({ kind: "oo-plan",
              meetingId: v.id, managerId: me, employeeId: p.id, date,
              time }, t("swIntelOps.ooDateSaved"))}>
            {t("swIntelOps.ooSaveDate")}</button>
        </div>
        <ClashNotes warnings={warn} name={c.name} />
      </Card>
      <Card as="section" labelledBy="br-brief" informational>
        <SectionHeader level={2} id="br-brief"
          title={t("swIntelOps.ooBriefHead")} />
        <ul className={s.list}>
          <Card as="li" variant="flat" pad="md" informational
            className={s.stack}>
            <SectionHeader level={3} title={t("swIntelOps.ooGoals")} />
          <ul>{brief.goals.map((g) => (
            <li key={g.title}>{t("swIntelOps.ooGoalLine", { title: g.title,
              progress: g.progressText, status: g.status })}</li>))}
          {brief.krs.map((k) => (
            <li key={k.title}>{t("swIntelOps.ooKrLine", { title: k.title,
              status: k.status, days: String(k.daysSince) })}</li>))}
          {brief.goals.length + brief.krs.length === 0 && (
            <li className={s.muted}>{t("swIntelOps.ooNoGoals")}</li>)}</ul>
          </Card>
          <Card as="li" variant="flat" pad="md" informational
            className={s.stack}>
            <SectionHeader level={3} title={t("swIntelOps.ooTasks")} />
            <p className={s.meta}>{t("swIntelOps.ooTasksOpen",
              { n: String(brief.tasks.open) })}</p>
            <ul>{brief.tasks.overdue.map((k) => (
              <li key={k.title}>{t("swIntelOps.ooSlipped",
                { title: k.title, due: k.due })}</li>))}
            {brief.tasks.soon.map((k) => (
              <li key={k.title}>{t("swIntelOps.ooDueSoon",
                { title: k.title, due: k.due })}</li>))}</ul>
          </Card>
          <Card as="li" variant="flat" pad="md" informational
            className={s.stack}>
            <SectionHeader level={3} title={t("swIntelOps.ooLeave")} />
          <p className={s.meta}>{[brief.leave.availableDays === null
            ? t("swIntelOps.ooLeaveNoBalance")
            : t("swIntelOps.ooLeaveAvailable",
              { n: String(brief.leave.availableDays) }),
          brief.leave.nextBooked === null ? t("swIntelOps.ooLeaveNone")
            : t("swIntelOps.ooLeaveNext", { date: brief.leave.nextBooked }),
          brief.leave.waiting > 0 ? t("swIntelOps.ooLeaveWaiting",
            { n: String(brief.leave.waiting) }) : ""]
            .filter((x) => x !== "").join(" ")}</p></Card>
          <Card as="li" variant="flat" pad="md" informational
            className={s.stack}>
            <SectionHeader level={3}
              title={t("swIntelOps.ooRecognition")} />
          <ul>{brief.recognition.map((r) => (
            <li key={r.text}>{r.text} <span className={s.meta}>
              {t("swIntelOps.ooRecognitionFrom",
                { from: r.from, on: r.on })}</span></li>))}
          {brief.recognition.length === 0 && (
            <li className={s.muted}>{t("swIntelOps.ooNoneRecorded")}</li>)}
          </ul></Card>
          <Card as="li" variant="flat" pad="md" informational
            className={s.stack}>
            <SectionHeader level={3}
              title={t("swIntelOps.ooLastMeeting")} />
          {brief.lastMeeting === null ? (
            <p className={s.muted}>{t("swIntelOps.ooNoEarlier")}</p>) : (
            <>
              <p className={s.meta}>{t("swIntelOps.ooHeldOn",
                { date: brief.lastMeeting.on })}</p>
              <ul>{brief.lastMeeting.open.map((q) => (
                <li key={q}>{t("swIntelOps.ooStillOpen",
                  { question: q })}</li>))}</ul>
            </>)}</Card>
        </ul>
        <Basis>{t("swIntelOps.ooReadFrom",
          { list: brief.basis.join(", ") })}</Basis>
      </Card>
      <Card as="section" labelledBy="br-notes" container>
        <SectionHeader level={2} id="br-notes"
          title={t("swIntelOps.ooNotes")} />
        <p className={s.muted}>{t("swIntelOps.ooNotesNote")}</p>
        <ul className={s.list} aria-label={t("swIntelOps.ooNotesAria")}>
          {notes.map((n) => (
            <Card as="li" variant="flat" pad="md" informational
              className={s.stack}
              key={`${String(n.seq)}${n.text}`}>{n.text}</Card>))}
          {notes.length === 0 && (
            <li className={s.muted}>{t("swIntelOps.cmnNoneYet")}</li>)}
        </ul>
        <div className={s.form}>
          <label className={s.field}>
            <span>{t("swIntelOps.ooAddNote")}</span>
            <textarea className={`${s.input} ${s.area}`} value={note}
              onChange={(e) => setNote(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={note.trim() === ""} onClick={() => {
              act.log({ kind: "oo-note", meetingId: v.id,
                text: note.trim() }, t("swIntelOps.ooNoteSaved"));
              setNote("");
            }}>{t("swIntelOps.ooSaveNote")}</button>
        </div>
      </Card>
      <Card as="section" labelledBy="br-shared" container>
        <SectionHeader level={2} id="br-shared"
          title={t("swIntelOps.ooSharedWith", { name: c.name(p.id) })} />
        <Shared c={c} managerId={me} employeeId={p.id} />
        <div className={s.form}>
          <label className={s.field}>
            <span>{t("swIntelOps.ooActionLabel")}</span>
            <input className={s.input} value={todo}
              onChange={(e) => setTodo(e.target.value)} /></label>
          <div className={s.row}>
            <label className={s.field}><span>{t("swIntelOps.ooFor")}</span>
              <select className={s.input} value={owner}
                onChange={(e) => setOwner(e.target.value)}>
                <option value={p.id}>{c.name(p.id)}</option>
                <option value={me}>{t("swIntelOps.ooMe")}</option>
              </select></label>
            <label className={s.field}><span>{t("swIntelOps.ooDue")}</span>
              <input type="date" className={s.input} value={due}
                onChange={(e) => setDue(e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={todo.trim() === "" || due === ""}
              onClick={() => {
                act.book({ title: todo.trim(), assigneeId: owner,
                  dueDate: due, note: t("swIntelOps.ooTaskNote",
                    { name: c.name(p.id) }) }, (taskId) => ({
                  kind: "oo-action", meetingId: v.id, text: todo.trim(),
                  ownerId: owner, due, taskId }),
                t("swIntelOps.ooActionBooked"));
                setTodo("");
              }}>{t("swIntelOps.ooBookTask")}</button>
          </div>
        </div>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => act.log({ kind: "oo-held", meetingId: v.id },
            t("swIntelOps.ooMarkedHeld"))}>
          {t("swIntelOps.ooMarkHeld")}</button>
      </Card>
    </Page>
  );
}

function addMinutes(hm: string, n: number): string {
  const m = Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5)) + n;
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m %
    60).padStart(2, "0")}`;
}
