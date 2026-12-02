import type { PolicyView } from "../../demo/data/safety-types";
import b from "../../ui/button.module.css";
import { FilterList, KeyValues, RecordTabs } from "../../ui/templates";
import { History } from "../papers/History";
import { Stack } from "../papers/Status";
import { Outside } from "../team/common";
import { Avatar, Card, SectionHeader } from "../../ui/kit";
import { Chip, safetyHref, useSafety, type Safety } from "./common";
import { fill, T } from "./words";
import s from "./safety.module.css";
import { SignLink } from "../esign/Sign";

const W = T.policies;

/** The reads once this visit's marks are laid over the data. */
function readCount(pol: PolicyView, sf: Safety): number {
  return pol.acks.filter((a) => a.done ||
    sf.marks[`ack:${pol.id}:${a.employeeId}`] !== undefined).length;
}

/** P53, Policies: version, date, owner and who has read it. */
export function Policies(p: { rest: string[] }) {
  const sf = useSafety();
  const rows = sf.data.safety.policies();
  if (p.rest[0] !== undefined) {
    return <Policy row={rows.find((x) => x.id === p.rest[0]) ?? null}
      sf={sf} />;
  }
  return (
    <FilterList title={W.title} lede={W.lede} rows={rows}
      rowKey={(x) => x.id} searchText={(x) => `${x.name} ${x.ownerName}`}
      rowHref={(x) => safetyHref("policies", x.id)}
      segments={[
        { id: "all", label: W.all, match: () => true },
        { id: "unread", label: W.toRead,
          match: (x) => readCount(x, sf) < x.total },
      ]}
      columns={[
        { key: "n", label: W.policy, render: (x) => (
          <Stack main={x.name} sub={x.display.version} />) },
        { key: "e", label: W.effective, render: (x) => x.effectiveOn.display },
        { key: "o", label: W.owner, render: (x) => x.ownerName },
        { key: "r", label: W.read, render: (x) => {
          const n = readCount(x, sf);
          return <Chip tone={n === x.total ? "ok" : "warn"}>
            {`${n} of ${x.total}`}</Chip>;
        } },
      ]}
      empty={W.empty} />
  );
}

function Policy(p: { row: PolicyView | null; sf: Safety }) {
  const r = p.row;
  if (r === null) return <Outside />;
  const n = readCount(r, p.sf);
  return (
    <RecordTabs title={r.name} lede={r.summary}
      back={{ label: W.back, href: safetyHref("policies") }}
      stats={[{ label: W.version, value: r.version },
        { label: W.effective, value: r.effectiveOn.display },
        { label: W.read, value: `${n} of ${r.total}` }]}
      tabs={[
        { id: "about", label: W.about, render: () => (
          <>
            <KeyValues items={[
              { label: W.owner,
                value: `${r.ownerName}, ${r.ownerRole}` }]} />
            <Card pad="md" informational>
              <SectionHeader title={W.history} />
              <History items={r.history.map((h, i) => ({
                text: `Version ${h.version}`, when: h.effectiveOn.display
                  + (i === 0 ? ` (${W.current})` : ""),
                tone: i === 0 ? "ok" as const : "quiet" as const }))} />
            </Card>
          </>) },
        { id: "acks", label: W.acks, render: () => (
          <>
            <p className={s.note}>{W.ackNote}</p>
            <Card pad="none" container>
              <ul className={s.rows} aria-label={W.acks}>
                {r.acks.map((a) => {
                  const key = `ack:${r.id}:${a.employeeId}`;
                  const m = p.sf.marks[key];
                  const done = a.done || m !== undefined;
                  return (
                    <li key={a.employeeId} className={s.row}>
                      <span className={s.who}>
                        <Avatar id={a.employeeId} name={a.name} size={32} />
                        <Stack main={a.name} sub={a.jobText} />
                      </span>
                      {done ? (
                        <Chip tone="ok">{m !== undefined
                          ? p.sf.byLine("Read and acknowledged", m)
                          : a.display.status}</Chip>
                      ) : (
                        <span className={s.undone}>
                          <Chip tone="warn">{a.newJoiner
                            ? `${W.notYet} (${W.joinedAfter})` : W.notYet}
                          </Chip>
                          <button type="button"
                            className={`${b.btn} ${b.secondary}`}
                            aria-label={`${W.record}: ${a.name}`}
                            onClick={() => p.sf.mark(key, "read",
                              fill(W.recordedMsg, { name: a.name }))}>
                            {W.record}</button>
                          <SignLink docId={`policy:${r.id}:${a.employeeId}`} />
                        </span>)}
                    </li>);
                })}
              </ul>
            </Card>
          </>) },
      ]} />
  );
}
