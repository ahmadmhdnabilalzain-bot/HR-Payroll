import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { Button } from "../../ui/Button";
import { Drawer, useDrawerParam } from "../../ui/Drawer";
import { Guide, PageHead } from "../../ui/templates";
import { Avatar, Card, SectionHeader, StatusChip, type KitTone }
  from "../../ui/kit/index";
import tp from "../../ui/templates/templates.module.css";
import { isCleared, PROVIDER_LABEL, STATUS_IDS, statusOf, type StatusId }
  from "./model";
import { useVerify, type V } from "./view";
import { Outside } from "../../shell/Outside";
import s from "./verify.module.css";

export const TONE: Record<StatusId, KitTone> = { open: "neutral",
  waiting: "attention", provider: "info", results: "info",
  cleared: "positive", flagged: "critical", closed: "neutral" };

/** The hiring manager's view: a one-word chip, never a detail. */
function Chips({ v }: { v: V }) {
  const { say } = v;
  const mine = v.mine();
  return (
    <div className={tp.page}>
      <PageHead title={say("chip.title")} lede={say("chip.lede")} />
      {mine.length === 0 ? <Guide title={say("chip.guideTitle")}
        why={say("chip.guideWhy")}
        steps={[say("chip.s1"), say("chip.s2"), say("chip.s3")]}
        way={{ label: say("chip.way"),
          href: hrefOf("people", "recruiting") }} /> : (
        <Card as="section" pad="sm" informational>
          <ul className={s.list} aria-label={say("chip.title")}>
            {mine.map((c) => {
              const k = v.fold.cases.find((x) => x.candidateId === c.id &&
                isCleared(x));
              return (
                <li key={c.id} className={s.row}>
                  <span className={s.who}>
                    <Avatar id={c.id} name={v.nameOf(c.id)} size={32} />
                    <span>{v.nameOf(c.id)}</span>
                  </span>
                  {k !== undefined ? (
                    <StatusChip tone="positive">{say("chip.cleared")}
                    </StatusChip>
                  ) : (
                    <StatusChip tone="neutral">{say("chip.not")}
                    </StatusChip>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}

function OpenForm({ v }: { v: V }) {
  const { say } = v;
  const busy = new Set(v.fold.cases.filter((c) => c.closed === null)
    .map((c) => c.candidateId));
  const options = v.cands.filter((c) => !busy.has(c.id));
  const types = v.fold.settings.types.filter((x) => x.on);
  const [cand, setCand] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const ok = cand !== "" && picked.length > 0;
  return (
    <Card container pad="md"><form className={s.stack} onSubmit={(e) => {
      e.preventDefault();
      if (!ok) return;
      v.act({ type: "verify-open", candidateId: cand, checks: picked,
        st: v.stamp() });
      setCand(""); setPicked([]);
    }}>
      <SectionHeader title={say("open.title")} />
      <label className={s.field}>{say("open.cand")}
        <select className={s.input} value={cand}
          onChange={(e) => setCand(e.target.value)}>
          <option value="">{say("open.pick")}</option>
          {options.map((c) => <option key={c.id} value={c.id}>
            {v.nameOf(c.id)}</option>)}
        </select>
      </label>
      <fieldset className={s.field}>
        <legend>{say("open.checks")}</legend>
        {types.map((t) => (
          <label key={t.id} className={s.check}>
            <input type="checkbox" checked={picked.includes(t.id)}
              onChange={(e) => setPicked(e.target.checked
                ? [...picked, t.id] : picked.filter((x) => x !== t.id))} />
            {t.label[v.lang]}
          </label>
        ))}
      </fieldset>
      <p className={s.muted}>{say("open.consentNote")}</p>
      <div className={s.actions}>
        <Button type="submit" variant="primary" disabled={!ok}>
          {say("open.go")}</Button>
      </div>
    </form></Card>
  );
}

export function Cases() {
  const v = useVerify();
  const { say, fold } = v;
  const [filter, setFilter] = useState<StatusId | "all">("all");
  const [why, setWhy] = useDrawerParam("counts");
  if (v.rights.chip) return <Chips v={v} />;
  if (!v.rights.read) return <Outside />;
  const count = (id: StatusId): number => fold.cases.filter((c) =>
    statusOf(c) === id).length;
  const rows = fold.cases.filter((c) => filter === "all" ||
    statusOf(c) === filter);
  return (
    <div className={tp.page}>
      <PageHead title={say("list.title")} lede={say("list.lede")}
        meta={<span>{say("provider")}: {PROVIDER_LABEL}</span>} />
      <div className={s.chips} role="group" aria-label={say("list.counts")}>
        <button type="button" className={s.chip}
          aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
          {say("status.all")} {fold.cases.length}</button>
        {STATUS_IDS.map((id) => (
          <button key={id} type="button" className={s.chip}
            aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {say(`status.${id}`)} {count(id)}</button>
        ))}
        <Button variant="quiet" onClick={() => setWhy(true)}>
          {say("list.howCounts")}</Button>
      </div>
      {rows.length === 0 ? <p className={s.muted}>{say("list.none")}</p> : (
        <Card container pad="sm">
          <ul className={s.list} aria-label={say("list.title")}>
            {rows.map((c) => (
              <li key={c.id} className={s.row}>
                <span className={s.who}>
                  <Avatar id={c.candidateId} name={v.nameOf(c.candidateId)}
                    size={32} />
                  <a className={s.link}
                    href={hrefOf("talent-verify", "case", c.id)}>
                    {v.nameOf(c.candidateId)}</a>
                </span>
                <span className={s.meta}>
                  <span className={s.muted}>{say("list.checks",
                    { n: c.checks.length })}, {PROVIDER_LABEL}</span>
                  <StatusChip tone={TONE[statusOf(c)]}>
                    {say(`status.${statusOf(c)}`)}</StatusChip>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {v.rights.edit && <OpenForm v={v} />}
      <Drawer open={why} onClose={() => setWhy(false)}
        title={say("counts.title")} lede={say("counts.lede")}>
        <ul className={s.plain}>
          {STATUS_IDS.map((id) => (
            <li key={id}>
              <p className={s.text}><strong>{say(`status.${id}`)}: {count(
                id)}</strong></p>
              <p className={s.muted}>{fold.cases.filter((c) =>
                statusOf(c) === id).map((c) => v.nameOf(c.candidateId))
                .join(", ") || say("counts.none")}</p>
            </li>
          ))}
        </ul>
      </Drawer>
    </div>
  );
}
