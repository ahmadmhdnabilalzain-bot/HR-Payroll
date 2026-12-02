import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { useDemo } from "../demo/state";
import { Avatar, Card } from "../ui/kit";
import { directoryExplain } from "./explain";
import { Frame } from "./IntranetView";
import { directoryRows, peopleNow, type DirectoryRow } from "./model";
import { useSay } from "./words";
import s from "./intranet.module.css";

/** One person: a card that holds a mail link, so it is a container. */
export function Person(p: { r: DirectoryRow }) {
  const { lang, say } = useSay();
  const r = p.r;
  return (
    <li data-testid="net-person">
      <Card as="div" container>
        <div className={s.person}>
          <Avatar id={r.id} name={r.name[lang]} size={40} />
          <div className={s.personText}>
            <h3 className={s.name}>{r.name[lang]}</h3>
            <span>{r.jobTitle[lang]}</span>
            <span className={s.muted}>{`${say("dirDepartment")}: ` +
              `${r.department[lang]} · ${say("dirLocation")}: ` +
              `${r.location[lang]}`}</span>
            <span>{`${say("dirEmail")}: `}
              <a href={`mailto:${r.email}`}>{r.email}</a></span>
            <span>{r.phone === null ? say("dirHidden")
              : `${say("dirPhone")}: ${r.phone}`}</span>
          </div>
        </div>
      </Card>
    </li>
  );
}

/** `#/intranet/directory`: search the people. No pay, no ID numbers. */
export function Directory() {
  const { data, state } = useDemo();
  const { say } = useSay();
  const [q, setQ] = useState("");
  const rows = directoryRows(data, state, q);
  return (
    <Frame id="net-h" title={say("dirTitle")} lede={say("dirLede")}
      tab="directory">
      <div className={s.field}>
        <label className={s.label} htmlFor="net-q">{say("dirSearch")}</label>
        <input id="net-q" type="search" className={s.input} value={q}
          aria-describedby="net-qh"
          onChange={(e) => setQ(e.target.value)} />
        <p id="net-qh" className={s.muted}>{say("dirSearchHelp")}</p>
      </div>
      <p className={s.muted} data-testid="net-count">
        <Explainable explanation={directoryExplain(say, rows.length,
          peopleNow(data).length)}>
          {say("dirCount", { n: rows.length })}</Explainable></p>
      {rows.length === 0 ? <p className={s.muted}>{say("dirNone")}</p> : (
        <ul className={s.grid} data-testid="net-people">
          {rows.map((r) => <Person key={r.id} r={r} />)}
        </ul>)}
    </Frame>
  );
}
