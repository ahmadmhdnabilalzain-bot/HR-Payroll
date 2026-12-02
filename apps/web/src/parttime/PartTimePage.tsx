import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { Guard, SubNav } from "./Bits";
import { isHours } from "./model";
import { usePt } from "./use";
import s from "./parttime.module.css";

/** The company's own full-time week, in hours. */
function Week() {
  const o = usePt();
  const { say, pt } = o;
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  const save = (): void => {
    const n = Number(text.trim().replace(",", "."));
    if (text.trim() === "" || !isHours(n)) {
      setBad(true);
      return;
    }
    setBad(false);
    o.run({ op: "week", hours: n }, "weekSaved");
    setText("");
  };
  return (
    <Card as="section" labelledBy="pt-week" pad="md">
      <SectionHeader level={2} id="pt-week" title={say("weekTitle")} />
      <div className={s.shown}>
        <p className={s.quiet}>{say("weekLede")}</p>
        <p className={s.line} data-week="">
          {pt.fullTimeHours === null ? say("weekNone")
            : say("weekNow", { hours: pt.fullTimeHours })}</p>
        <div className={s.form}>
          <label className={s.field}>
            <span>{say("weekLabel")}</span>
            <input inputMode="decimal" value={text} disabled={!o.may}
              onChange={(e) => setText(e.target.value)} />
            {bad && <small role="alert">{say("weekBad")}</small>}
          </label>
        </div>
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!o.may} onClick={save}>{say("weekSave")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={!o.may || pt.fullTimeHours === null}
            onClick={() => o.run({ op: "week", hours: null },
              "weekCleared")}>{say("weekClear")}</button>
        </div>
      </div>
    </Card>
  );
}

/** `#/parttime`: everyone, with contract hours where the company set. */
export function PartTimePage() {
  const o = usePt();
  const { say, pt, emps } = o;
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("ptTitle")} lede={say("ptLede")} />
        <SubNav here="hours" />
        <Week />
        {emps.length === 0 ? (
          <Card pad="md" informational>
            <p className={s.quiet}>{say("noPeople")}</p>
          </Card>
        ) : (
          <Card container pad="none">
            <div className={s.tableWrap}>
              <table className={s.table} data-people="">
                <caption className="visually-hidden">{say("ptTitle")}
                </caption>
                <thead><tr>
                  <th scope="col">{say("colPerson")}</th>
                  <th scope="col">{say("colDept")}</th>
                  <th scope="col" className={s.num}>{say("colHours")}</th>
                  <th scope="col"><span className="visually-hidden">
                    {say("open")}</span></th>
                </tr></thead>
                <tbody>
                  {emps.map((e) => {
                    const hrs = pt.hours[e.id];
                    return (
                      <tr key={e.id}>
                        <th scope="row">
                          <a href={hrefOf("parttime", "person", e.id)}>
                            {o.name(e.id)}</a></th>
                        <td>{o.dept(e.id)}</td>
                        <td className={s.num}>{hrs === undefined
                          ? say("fullTime")
                          : say("hoursOf", { hours: hrs })}</td>
                        <td><a className={`${b.btn} ${b.secondary}`}
                          href={hrefOf("parttime", "person", e.id)}
                          aria-label={`${say("open")}: ${o.name(e.id)}`}>
                          {say("open")}</a></td>
                      </tr>);
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </Guard>
  );
}
