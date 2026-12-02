import { useState } from "react";
import { addMonths } from "./dates";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Empty } from "../ui/templates";
import { useTemp } from "./ctx";
import { agencyUsable, mayAct } from "./model";
import { Field } from "./parts";
import type { Agency } from "./state";
import s from "./tempstaff.module.css";

/** One agency's check form: the licence number as the client wrote it
 * down, the day the client checked it, who, and the review date. */
function CheckForm(p: { a: Agency; done: () => void }) {
  const { tx, on, by, dispatch, say, data } = useTemp();
  const [no, setNo] = useState(p.a.licenceNo);
  const [day, setDay] = useState(p.a.checkedOn ?? on);
  const [who, setWho] = useState(p.a.checkedBy ||
    data.employee(by).name.en);
  const [until, setUntil] = useState(p.a.reviewOn ?? addMonths(on, 12));
  const ok = no.trim() !== "" && who.trim() !== "" && day !== "" &&
    day <= on && until >= day;
  return (
    <form className={s.fields} onSubmit={(e) => {
      e.preventDefault();
      if (!ok) return;
      dispatch({ type: "tmp-agency-check", id: p.a.id, licenceNo: no,
        checkedOn: day, checkedBy: who, reviewOn: until, on, by });
      say("toastChecked");
      p.done();
    }}>
      <Field id={`ck-no-${p.a.id}`} label={tx("licenceNo")} value={no}
        onChange={setNo} />
      <Field id={`ck-on-${p.a.id}`} label={tx("checkedOn")} type="date"
        value={day} onChange={setDay} />
      <Field id={`ck-by-${p.a.id}`} label={tx("checkedBy")} value={who}
        onChange={setWho} />
      <Field id={`ck-rv-${p.a.id}`} label={tx("reviewOn")} type="date"
        value={until} onChange={setUntil} />
      <div className={s.row}>
        <button type="submit" disabled={!ok}
          className={`${b.btn} ${b.primary}`}>{tx("saveCheck")}</button>
      </div>
    </form>
  );
}

function AgencyLine(p: { a: Agency }) {
  const { tx, lang, on, by, dispatch, state, say } = useTemp();
  const [open, setOpen] = useState(false);
  const a = p.a;
  const u = agencyUsable(a, on);
  const act = mayAct(state);
  const day = (iso: string | null): string => iso === null
    ? tx("notRecorded") : formatDate(iso, lang);
  return (
    <li data-testid={`agency-${a.ref}`}>
      <Card container pad="md">
        <SectionHeader level={3} title={`${a.name} · ${a.ref}`} />
        <div className={s.row}>
          <StatusChip tone={u.ok ? "positive" : "attention"}>
            {u.ok ? tx("canSchedule") : tx(`why_${u.why ?? "no-check"}`)}
          </StatusChip>
        </div>
        <dl className={s.facts}>
          <dt>{tx("licenceNo")}</dt><dd>{a.licenceNo}</dd>
          <dt>{tx("checkedOn")}</dt><dd>{day(a.checkedOn)}</dd>
          <dt>{tx("checkedBy")}</dt>
          <dd>{a.checkedBy === "" ? tx("notRecorded") : a.checkedBy}</dd>
          <dt>{tx("reviewOn")}</dt><dd>{day(a.reviewOn)}</dd>
          <dt>{tx("status")}</dt>
          <dd>{tx(a.status === "active" ? "stActive" : "stSuspended")}</dd>
        </dl>
        {act && (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              aria-expanded={open} onClick={() => setOpen(!open)}>
              {tx("recordCheck")}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                dispatch({ type: "tmp-agency-status", id: a.id, by, on,
                  status: a.status === "active" ? "suspended" : "active" });
                say(a.status === "active" ? "toastSuspended"
                  : "toastReinstated");
              }}>
              {tx(a.status === "active" ? "suspend" : "reinstate")}</button>
          </div>)}
        {act && open && <CheckForm a={a} done={() => setOpen(false)} />}
      </Card>
    </li>
  );
}

function AddAgency() {
  const { tx, on, by, dispatch, say, data } = useTemp();
  const [name, setName] = useState("");
  const [no, setNo] = useState("");
  const [day, setDay] = useState("");
  const [who, setWho] = useState("");
  const [until, setUntil] = useState("");
  const checked = day !== "";
  const ok = name.trim() !== "" && no.trim() !== "" && (!checked ||
    (who.trim() !== "" && day <= on && until >= day));
  return (
    <Card as="section" pad="md" container>
      <form className={s.fields} aria-label={tx("addAgency")}
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          dispatch({ type: "tmp-agency-add", name, licenceNo: no,
            checkedOn: checked ? day : null, checkedBy: who,
            reviewOn: checked ? until : null, on, by });
          say("toastAgency");
          setName(""); setNo(""); setDay(""); setWho(""); setUntil("");
        }}>
        <Field id="ag-name" label={tx("agencyName")} value={name}
          onChange={setName} />
        <Field id="ag-no" label={tx("licenceNo")} value={no}
          onChange={setNo} />
        <Field id="ag-day" label={tx("checkedOn")} type="date" value={day}
          onChange={(v) => {
            setDay(v);
            if (v !== "" && until === "") setUntil(addMonths(v, 12));
            if (v !== "" && who === "") setWho(data.employee(by).name.en);
          }} />
        <Field id="ag-who" label={tx("checkedBy")} value={who}
          onChange={setWho} />
        <Field id="ag-until" label={tx("reviewOn")} type="date"
          value={until} onChange={setUntil} />
        <p className={`${s.muted} ${s.wide}`}>{tx("addAgencyHint")}</p>
        <div className={`${s.row} ${s.wide}`}>
          <button type="submit" disabled={!ok}
            className={`${b.btn} ${b.primary}`}>{tx("addAgency")}</button>
        </div>
      </form>
    </Card>
  );
}

/** `#/tempstaff`: the agencies and the licence checks the client has
 * recorded. */
export function Agencies() {
  const { tx, state } = useTemp();
  return (
    <div className={s.stack}>
      <Card informational pad="md">
        <p className={s.body} data-testid="temp-rule">{tx("rule")}</p>
      </Card>
      {state.tmpAgencies.length === 0 ? (
        <div data-testid="temp-no-agency">
          <Empty compact title={tx("noAgency")} /></div>
      ) : (
        <ul className={s.list} data-testid="temp-agencies">
          {state.tmpAgencies.map((a) => <AgencyLine key={a.id} a={a} />)}
        </ul>)}
      {mayAct(state) && <AddAgency />}
    </div>
  );
}
