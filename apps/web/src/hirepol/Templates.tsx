import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import hp from "./hirepol.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { libraryOf, whyNotTemplate, type LibEntry } from "./model";
import { useHirePol, type HirePolApi } from "./useHirePol";

const lines = (s: string): string[] => s.split("\n").map((x) => x.trim())
  .filter((x) => x !== "");

/** One template: its text, the lists and the years, edited by HR. */
function Row(p: { o: HirePolApi; e: LibEntry }) {
  const { o, e } = p;
  const { say, seat } = o;
  const toast = useToast();
  const hr = seat === "hr";
  const [text, setText] = useState(e.description);
  const [must, setMust] = useState(e.mustHave.join("\n"));
  const [nice, setNice] = useState(e.niceToHave.join("\n"));
  const [years, setYears] = useState(String(e.yearsMin));
  const edit = (): { description: string; mustHave: string[];
    niceToHave: string[]; yearsMin: number } => ({ description: text,
    mustHave: lines(must), niceToHave: lines(nice),
    yearsMin: Number(years) });
  const bad = whyNotTemplate(edit(), []);
  const reset = (): void => {
    o.act({ type: "hp-tpl-reset", id: e.id, by: o.me, on: o.stamp() });
    toast.show(say("tpl.resetDone"));
  };
  return (
    <li>
      <details>
        <summary className={hp.tplHead}>
          {e.title}{e.edited ? ` (${say("tpl.edited")})` : ""}
          {e.kind === "custom" ? ` (${say("tpl.yours")})` : ""}</summary>
        <div className={hp.stack}>
          <label className={hp.field}><span>{say("tpl.text")}</span>
            <textarea rows={8} value={text} readOnly={!hr}
              onChange={(x) => setText(x.target.value)} /></label>
          <label className={hp.field}><span>{say("tpl.must")}</span>
            <textarea value={must} readOnly={!hr}
              onChange={(x) => setMust(x.target.value)} />
            <small>{say("tpl.oneLine")}</small></label>
          <label className={hp.field}><span>{say("tpl.nice")}</span>
            <textarea value={nice} readOnly={!hr}
              onChange={(x) => setNice(x.target.value)} /></label>
          <label className={hp.field}><span>{say("tpl.years")}</span>
            <input type="number" min={0} max={40} value={years}
              readOnly={!hr} onChange={(x) => setYears(x.target.value)} />
          </label>
          {hr && (
            <div className={hp.actions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={bad !== null} onClick={() => {
                  o.act({ type: "hp-tpl-save", id: e.id, edit: edit(),
                    by: o.me, on: o.stamp() });
                  toast.show(say("tpl.saved"));
                }}>{say("tpl.save")}</button>
              {e.edited && e.kind !== "custom" && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={reset}>{say("tpl.reset")}</button>)}
              {e.kind === "custom" && (
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => {
                    o.act({ type: "hp-tpl-remove", id: e.id, by: o.me,
                      on: o.stamp() });
                    toast.show(say("tpl.removed"));
                  }}>{say("tpl.remove")}</button>)}
            </div>
          )}
        </div>
      </details>
    </li>
  );
}

function Add(p: { o: HirePolApi }) {
  const { o } = p;
  const { say, data } = o;
  const toast = useToast();
  const roles = data.hiring.roles();
  const [title, setTitle] = useState("");
  const [base, setBase] = useState(roles[0]?.jobKey ?? "");
  const [text, setText] = useState("");
  const edit = { description: text, mustHave: [] as string[],
    niceToHave: [] as string[], yearsMin: 2 };
  const bad = whyNotTemplate({ ...edit, title, baseJobKey: base }, roles);
  return (
    <form className={hp.stack} onSubmit={(e) => {
      e.preventDefault();
      if (bad !== null) return;
      o.act({ type: "hp-tpl-add", title, baseJobKey: base, edit,
        roles: roles.map((r) => r.jobKey), by: o.me, on: o.stamp() });
      toast.show(say("tpl.added"));
      setTitle("");
      setText("");
    }}>
      <h3 className={hp.subhead}>{say("tpl.add")}</h3>
      <label className={hp.field}><span>{say("tpl.addTitle")}</span>
        <input value={title} maxLength={60}
          onChange={(e) => setTitle(e.target.value)} /></label>
      <label className={hp.field}><span>{say("tpl.addBase")}</span>
        <select value={base} onChange={(e) => setBase(e.target.value)}>
          {roles.map((r) => <option key={r.jobKey} value={r.jobKey}>
            {r.title}</option>)}
        </select><small>{say("tpl.addBaseHelp")}</small></label>
      <label className={hp.field}><span>{say("tpl.text")}</span>
        <textarea rows={5} value={text}
          onChange={(e) => setText(e.target.value)} /></label>
      <div className={hp.actions}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}
          disabled={bad !== null}>{say("tpl.addGo")}</button>
      </div>
    </form>
  );
}

/** The client's job-description library: edit any, add its own. */
export function Templates() {
  const o = useHirePol();
  const { say, data, pol } = o;
  const lib = libraryOf(data, pol);
  return (
    <Card as="section" labelledBy="tpl-title" pad="md" container>
      <div className={hp.stack}>
        <SectionHeader level={2} id="tpl-title" title={say("tpl.title")} />
        <p className={hp.quiet}>{say("tpl.sub")}</p>
        {o.seat !== "hr" && <p className={hp.quiet}>{say("tpl.hrOnly")}</p>}
        <ul className={hp.rows} aria-label={say("tpl.title")}>
          {lib.map((e) => <Row key={`${e.id}:${e.edited}`} o={o} e={e} />)}
        </ul>
        {o.seat === "hr" && <Add o={o} />}
      </div>
    </Card>
  );
}
