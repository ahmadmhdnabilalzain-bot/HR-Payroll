import { useState } from "react";
import {
  LATENCY_KIND_WORD,
  LATENCY_KINDS,
  LATENCY_NOTE,
} from "../../demo/data/governance";
import type { LatencyCell, LatencyGrid }
  from "../../demo/data/governance-types";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { gate, viewerOf } from "./access";
import { Block, GovPage, NotOpen, SceneNote, Strip, govHref } from "./bits";
import { settingNow } from "./model";
import s from "./gov.module.css";

const level = (m: number | null, max: number): number =>
  m === null || max <= 0 ? 0 : Math.min(4, Math.max(1, Math.ceil(
    (m / max) * 4)));

/**
 * `#/intel/latency`: where approvals wait (spec 5). Median hours from
 * request to decision by the requester's department and the request
 * kind, and by approver ROLE. Process data: no person is named or
 * ranked, a group under the minimum is hidden, and a total that would
 * give a hidden cell away is hidden with it. The chairman reads it too.
 */
export function LatencyPage() {
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const [by, setBy] = useState<"dept" | "role">("dept");
  const g = gate(v, "latency");
  if (g !== "ok") return <NotOpen off={g === "off"} />;
  const min = settingNow(state, "latency.minGroup");
  const grid = data.governance.grid(by, min);
  const records = data.governance.latency();
  const trail = records.filter((r) => r.source === "trail").length;
  const max = Math.max(0, ...grid.rows.flatMap((r) => r.cells)
    .map((c) => c.median ?? 0));
  return (
    <GovPage id="lat-h" title="Approval speed"
      state={grid.grand.hidden ? { word: "Median hidden" }
        : { word: `Median ${String(grid.grand.median)} h` }}
      lede="Where approvals wait, by department and by kind of request.
        This is about the process, not about people."
      back={{ label: "Governance", href: govHref() }}>
      <Strip items={[["Requests counted", records.length],
        ["From the audit trail", trail], ["Smallest group shown", min]]} />
      <p className={s.note}>{LATENCY_NOTE}</p>
      <div className={s.row} role="group" aria-label="Group by">
        <button type="button" aria-pressed={by === "dept"}
          className={`${b.btn} ${by === "dept" ? b.primary : b.secondary}`}
          onClick={() => setBy("dept")}>By department</button>
        <button type="button" aria-pressed={by === "role"}
          className={`${b.btn} ${by === "role" ? b.primary : b.secondary}`}
          onClick={() => setBy("role")}>By approver role</button>
      </div>
      <Block id="lat-grid" title={by === "dept"
        ? "Hours to decide, by requester's department"
        : "Hours to decide, by approver role"}>
        <Heat grid={grid} max={max} min={min}
          corner={by === "dept" ? "Department" : "Approver role"} />
      </Block>
      <p className={s.muted}>The records beyond the trail are a sample
        history for this demo, marked as such. Change the smallest group
        in the governance settings.</p>
      <SceneNote />
    </GovPage>
  );
}

function Cell(p: { c: LatencyCell; max: number; min: number }) {
  if (p.c.hidden) {
    return <td className={`${s.num} ${s.hiddenCell}`}
      title={`Fewer than ${p.min} requests`}>Fewer than {p.min}</td>;
  }
  return (
    <td className={`${s.num} ${s.heat}`}
      data-level={level(p.c.median, p.max)}>
      {p.c.median} h <span className={s.muted}>({p.c.n})</span>
    </td>
  );
}

function Total(p: { c: LatencyCell | null; min: number }) {
  return p.c === null ? <td className={`${s.num} ${s.hiddenCell}`}
    title="Hidden: it would give away a group smaller than the minimum">
    Not shown</td> : <td className={s.num}><strong>{p.c.median} h</strong>
    {" "}<span className={s.muted}>({p.c.n})</span></td>;
}

function Heat(p: { grid: LatencyGrid; max: number; min: number;
  corner: string }) {
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <caption className="visually-hidden">Median hours from request
          to decision</caption>
        <thead>
          <tr><th scope="col">{p.corner}</th>
            {LATENCY_KINDS.map((k) => <th key={k} scope="col"
              className={s.num}>{LATENCY_KIND_WORD[k]}</th>)}
            <th scope="col" className={s.num}>All kinds</th></tr>
        </thead>
        <tbody>
          {p.grid.rows.map((r) => (
            <tr key={r.id}><th scope="row">{r.label}</th>
              {r.cells.map((c, i) => <Cell key={i} c={c} max={p.max}
                min={p.min} />)}
              <Total c={r.total} min={p.min} /></tr>))}
        </tbody>
        <tfoot>
          <tr><th scope="row">All</th>
            {p.grid.columns.map((c) => <Total key={c.id} c={c.total}
              min={p.min} />)}
            <Total c={p.grid.grand.hidden ? null : p.grid.grand}
              min={p.min} /></tr>
        </tfoot>
      </table>
    </div>
  );
}
