import { hrefOf } from "../../demo/route";
import { mayOpenPage } from "./access";
import { enabled, OPS_MODULES, type OpsModuleId } from "./ops-modules";
import { Page, useOps } from "./ui";
import s from "./ops.module.css";

const JOB: Record<OpsModuleId, { page: string; line: string }> = {
  "bus-factor": { page: "bus-factor", line: "Who alone holds a skill, " +
    "an approval or a system right, and a cross-training plan to book." },
  skills: { page: "skills", line: "Skills you confirm yourself, and " +
    "short internal projects offered with your consent." },
  ramp: { page: "ramp", line: "A new hire's first weeks against how " +
    "past hires went. No score." },
  "one-on-one": { page: "one-on-one", line: "A private brief before a " +
    "one-to-one, and a shared agenda." },
  "role-creep": { page: "role-creep", line: "A prompt to review a role " +
    "when the work no longer matches the profile." },
  contractors: { page: "contractors", line: "Signals to review when a " +
    "contractor's arrangement looks like employment." },
  clash: { page: "clash", line: "Holiday, Ramadan, Friday prayer and " +
    "leave warnings for any date." },
  housing: { page: "housing", line: "Accommodation units, beds, leases " +
    "and move-in and move-out steps." },
  ppe: { page: "ppe", line: "Kit and uniform issued, stock, and " +
    "reorders before expiry." },
  "roll-call": { page: "roll-call", line: "Who is safe and who needs " +
    "help, answered by each person." },
};

/** `#/intel`: the modules the company has on, for this person. */
export function Front() {
  const c = useOps();
  const mine = OPS_MODULES.filter((m) => enabled(c.set, m.id) &&
    mayOpenPage(JOB[m.id].page, c.viewer));
  return (
    <Page id="intel-front" title="Insight and operations"
      lede="Prompts from the company's own records, and the field tools it
        has switched on. Each shows what it read; none decides for you."
      back={{ label: "Home", href: hrefOf("home") }}>
      <ul className={s.list}>
        {mine.map((m) => (
          <li key={m.id} className={s.card}>
            <h2 className={s.cardTitle}>
              <a href={hrefOf("intel", JOB[m.id].page)}>{m.title}</a></h2>
            <p className={s.meta}>{JOB[m.id].line}</p>
          </li>))}
        {mine.length === 0 && (
          <li className={s.muted}>Nothing here is on for your seat.</li>)}
      </ul>
    </Page>
  );
}
