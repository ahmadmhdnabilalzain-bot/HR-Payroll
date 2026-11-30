import { useState } from "react";
import { WHISTLE_CATEGORIES, WHISTLE_DEMO_NOTICE } from "./data";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { css as s, dayText, Notice, OutsideFrame } from "./parts";
import { useStore } from "./store";
import { intelStore } from "./state";
import { DEMO_KEYS, whistlePort, type CaseView } from "./whistle";

/**
 * `#/intel/report`: the page where anyone raises a concern. It lives
 * outside the app's shell, it asks nothing about the person, and it
 * reads the demo's data only for the company's name and the day. It
 * never calls the audit trail: nothing about the reporter is recorded
 * anywhere. The reporter keeps a key; the key is the only way back.
 *
 * DEMO ONLY: see the notice. Real anonymity needs its own backend and a
 * security review before it is called anonymous.
 */
export function ReportPage() {
  const { data } = useDemo();
  const on = useStore(intelStore).settings.flags.whistle;
  const day = data.people.asOf;
  return (
    <OutsideFrame company={data.companyName.en}
      title="Raise a concern" state={{ word: on ? "Open" : "Switched off",
        tone: on ? "success" : "warning" }}
      sub="You can also check one you raised">
      <p className={s.banner} role="note">{WHISTLE_DEMO_NOTICE}</p>
      {!on ? <Notice strong title="Switched off">This channel is not on for
        this company.</Notice> : (
        <>
          <p className={s.body}>You do not have to give your name. This page
            does not ask who you are. The HR team and an independent
            reviewer can answer you here.</p>
          <New day={day} />
          <Check day={day} />
        </>)}
    </OutsideFrame>
  );
}

function New(p: { day: string }) {
  const [cat, setCat] = useState("");
  const [text, setText] = useState("");
  const [key, setKey] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  if (key !== null) {
    return (
      <div className={s.card}>
        <h2 className={s.cardTitle}>Your key</h2>
        <p className={s.keyBox} data-testid="case-key">{key}</p>
        <p className={s.body}>Write this key down or keep it somewhere
          safe. It is shown once. It is the only way back to your case, and
          nobody can recover it for you.</p>
        <label className={s.check}>
          <input type="checkbox" checked={saved}
            onChange={(e) => setSaved(e.target.checked)} />
          <span>I have saved my key.</span></label>
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => { void navigator.clipboard?.writeText(key); }}>
            Copy the key</button>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!saved} onClick={() => {
              setKey(null); setSaved(false); setText(""); setCat("");
            }}>Done</button>
        </div>
      </div>);
  }
  return (
    <form className={s.card} onSubmit={(e) => {
      e.preventDefault();
      if (cat === "" || text.trim() === "") return;
      void whistlePort.open(cat, text.trim(), p.day).then((r) =>
        setKey(r.key));
    }}>
      <h2 className={s.cardTitle}>Your concern</h2>
      <div className={s.form}>
        <label className={s.field}>What is it about
          <select className={s.input} value={cat}
            onChange={(e) => setCat(e.target.value)}>
            <option value="">Choose one</option>
            {WHISTLE_CATEGORIES.map((c) => <option key={c.id} value={c.id}>
              {c.label}</option>)}
          </select></label>
        <label className={s.field}>What happened
          <textarea className={`${s.input} ${s.area}`} value={text}
            onChange={(e) => setText(e.target.value)} /></label>
        <p className={s.muted}>Leave out anything that would name you if you
          want to stay unknown.</p>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={cat === "" || text.trim() === ""}>Send concern</button>
        </div>
      </div>
    </form>
  );
}

function Check(p: { day: string }) {
  const [key, setKey] = useState("");
  const [view, setView] = useState<CaseView | null | undefined>(undefined);
  const [text, setText] = useState("");
  const load = async (): Promise<void> => {
    setView(await whistlePort.read(key));
  };
  return (
    <div className={s.card}>
      <h2 className={s.cardTitle}>Check a case</h2>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        void load();
      }}>
        <label className={s.field}>Your key
          <input className={`${s.input} ${s.mono}`} value={key}
            autoComplete="off" onChange={(e) => setKey(e.target.value)} />
        </label>
        <p className={s.muted}>Demo keys: {DEMO_KEYS.join(" or ")}.</p>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.secondary}`}
            disabled={key.trim() === ""}>Open my case</button>
        </div>
      </form>
      {view === null && <p role="alert">No case matches that key.</p>}
      {view !== null && view !== undefined && (
        <div className={s.section}>
          <p className={s.muted}>Case {view.id}, {view.category},
            {" "}{view.status}</p>
          <ul className={s.thread}>
            {view.thread.map((m, n) => (
              <li key={n} className={`${s.msg} ${m.from === "reporter"
                ? s.msgYou : ""}`}>
                <span className={s.who}>{m.from === "reporter" ? "You"
                  : m.from === "hr" ? "HR" : m.from === "reviewer"
                    ? "Independent reviewer" : m.from === "gm"
                      ? "General manager" : "Chairman"}, {dayText(m.on)}
                </span>
                <span>{m.text}</span>
              </li>))}
          </ul>
          {view.status !== "closed" && (
            <form className={s.form} onSubmit={(e) => {
              e.preventDefault();
              if (text.trim() === "") return;
              void whistlePort.reply(key, text.trim(), p.day)
                .then(() => { setText(""); return load(); });
            }}>
              <label className={s.field}>Your reply
                <textarea className={`${s.input} ${s.area}`} value={text}
                  onChange={(e) => setText(e.target.value)} /></label>
              <div className={s.row}>
                <button type="submit" className={`${b.btn} ${b.primary}`}
                  disabled={text.trim() === ""}>Send reply</button>
              </div>
            </form>)}
        </div>)}
    </div>
  );
}
