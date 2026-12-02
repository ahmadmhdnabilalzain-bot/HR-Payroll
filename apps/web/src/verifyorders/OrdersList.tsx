import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Button } from "../ui/Button";
import { Card, SectionHeader } from "../ui/kit";
import { Guide, PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { Status } from "./Status";
import { statusOf, subjectKey, type Subject }
  from "./model";
import c from "./verifyorders.module.css";
import { TONE, type V } from "./view";

interface Option { subject: Subject; label: string; group: string }

/** Everyone an order can start for: candidates, then new joiners. */
function optionsOf(v: V): Option[] {
  const cands = v.cands.map((c): Option => ({
    subject: { kind: "candidate", id: c.id },
    label: v.name({ kind: "candidate", id: c.id }),
    group: v.say("list.candidates") }));
  const joiners = v.joiners.map((p): Option => ({
    subject: { kind: "joiner", id: p.id }, label: p.name[v.lang],
    group: v.say("list.joiners") }));
  return [...cands, ...joiners];
}

function StartForm({ v }: { v: V }) {
  const { say } = v;
  const open = new Set(v.fold.orders.filter((o) => o.decision === null)
    .map((o) => subjectKey(o.subject)));
  const options = optionsOf(v).filter((o) => !open.has(subjectKey(
    o.subject)));
  const [pick, setPick] = useState("");
  const chosen = options.find((o) => subjectKey(o.subject) === pick);
  const groups = [...new Set(options.map((o) => o.group))];
  return (
    <Card as="section" labelledBy="vo-start" container>
      <form className={tp.form} onSubmit={(e) => {
        e.preventDefault();
        if (chosen === undefined) return;
        v.act({ type: "verifyorders-open", subject: chosen.subject,
          st: v.stamp() });
        setPick("");
      }}>
        <SectionHeader level={2} id="vo-start" title={say("list.start")} />
        {options.length === 0 ? <p className={c.note}>
          {say("subject.none")}</p> : (
          <label className={tp.field}>{say("list.subject")}
            <select value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">{say("list.pick")}</option>
              {groups.map((g) => (
                <optgroup key={g} label={g}>
                  {options.filter((o) => o.group === g).map((o) => (
                    <option key={subjectKey(o.subject)}
                      value={subjectKey(o.subject)}>{o.label}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        )}
        <div className={`${tp.formActions} ${c.actions}`}>
          <Button type="submit" variant="primary"
            disabled={chosen === undefined}>{say("list.go")}</Button>
        </div>
      </form>
    </Card>
  );
}

export function OrdersList({ v }: { v: V }) {
  const { say } = v;
  return (
    <div className={tp.page}>
      <PageHead title={say("title")} lede={say("lede")}
        meta={<span>{say("provider", { name: say("providerName") })}</span>} />
      {v.orders.length === 0 ? (
        <Guide title={say("list.noneTitle")} why={say("list.noneWhy")}
          steps={[say("list.step1"), say("list.step2"),
            say("list.step3")]} />
      ) : (
        <Card as="section" ariaLabel={say("title")} container>
          <ul className={c.list} aria-label={say("title")}>
            {v.orders.map((o) => {
              const st = statusOf(o, v.asOf);
              return (
                <li key={o.id} className={c.row}>
                  <a className={c.rowLink} href={hrefOf("verify-orders",
                    o.id)}>{v.name(o.subject)}</a>
                  <Status tone={TONE[st]}>{say(`status.${st}`)}</Status>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      <StartForm v={v} />
    </div>
  );
}
