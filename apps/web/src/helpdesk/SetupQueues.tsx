import { useState } from "react";
import { ExplainLink, Explainable } from "../components/explain";
import { deskHref } from "./bits";
import type { AutoAssign, Kind, Queue } from "./model";
import { routeExplain } from "./setup-explain";
import { Btn, listOf, Multi, Pick, Problems, Text } from "./setup-ui";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import s from "./helpdesk.module.css";
import c from "./setup.module.css";

const AUTOS: AutoAssign[] = ["manual", "round-robin", "least-loaded"];

function Editor(p: { desk: Desk; q: Queue; done: () => void }) {
  const { desk, q } = p;
  const { say } = desk;
  const people = desk.data.people.people();
  const [nameEn, setNameEn] = useState(q.name.en);
  const [nameAr, setNameAr] = useState(q.name.ar);
  const [kind, setKind] = useState<Kind>(q.kind);
  const [members, setMembers] = useState(q.members);
  const [lead, setLead] = useState(q.lead);
  const [auto, setAuto] = useState<AutoAssign>(q.auto);
  const [policyId, setPolicyId] = useState(q.policyId);
  const [kw, setKw] = useState(q.keywords.join(", "));
  const lines = [...(nameEn.trim() === "" ? [say("set.err.qname")] : []),
    ...(members.length === 0 ? [say("set.err.members")] : []),
    ...(members.length > 0 && !members.includes(lead)
      ? [say("set.err.lead")] : []),
    ...(desk.w.policies.some((x) => x.id === policyId) ? []
      : [say("set.err.policy")])];
  const save = (): void => {
    desk.act({ type: "hd-queue-save", by: desk.me, at: desk.now,
      queue: { ...q, name: { en: nameEn, ar: nameAr }, kind, members,
        lead, auto, policyId, keywords: listOf(kw) } });
    p.done();
  };
  return (
    <Card container variant="flat" pad="md">
      <div className={s.grid2}>
        <Text label={say("set.q.nameEn")} value={nameEn} dir="ltr"
          onChange={setNameEn} />
        <Text label={say("set.q.nameAr")} value={nameAr} dir="rtl"
          onChange={setNameAr} />
        <Pick label={say("set.q.kind")} value={kind}
          options={[["customer", say("core.kind.customer")],
            ["staff", say("core.kind.staff")]]}
          onChange={(v) => setKind(v as Kind)} />
        <Pick label={say("set.q.auto")} value={auto}
          options={AUTOS.map((a): [string, string] =>
            [a, say(`set.auto.${a}` as WordKey)])}
          onChange={(v) => setAuto(v as AutoAssign)} />
        <Pick label={say("set.q.policy")} value={policyId}
          options={desk.w.policies.map((x): [string, string] =>
            [x.id, x.name[desk.lang]])} onChange={setPolicyId} />
        <Pick label={say("set.q.lead")} value={lead}
          options={[["", say("vis.choose")], ...people.map(
            (x): [string, string] => [x.id, x.name[desk.lang]])]}
          onChange={setLead} />
      </div>
      <Multi legend={say("set.q.members")} empty={say("set.q.noPeople")}
        picks={people.map((x): [string, string] =>
          [x.id, x.name[desk.lang]])} chosen={members}
        onChange={setMembers} />
      <Text label={say("set.q.kw")} value={kw} onChange={setKw} />
      <Problems title={say("set.problems")} lines={lines} />
      <div className={s.actions}>
        <Btn primary disabled={lines.length > 0} onClick={save}>
          {say("set.q.save")}</Btn>
        <Btn onClick={p.done}>{say("set.cancel")}</Btn>
      </div>
    </Card>
  );
}

const BLANK: Queue = { id: "", name: { en: "", ar: "" }, kind: "customer",
  members: [], lead: "", auto: "manual", policyId: "", keywords: [],
  last: "" };

/** Queues: list, edit, add, and how a ticket finds its queue. */
export function SetupQueues(p: { desk: Desk }) {
  const { desk } = p;
  const { say } = desk;
  const [edit, setEdit] = useState<Queue | null>(null);
  const first = desk.w.policies[0]?.id ?? "";
  const policyName = (id: string): string => desk.w.policies.find(
    (x) => x.id === id)?.name[desk.lang] ?? id;
  return (
    <div className={c.section} id="queues">
    <Card as="section" labelledBy="set-q" pad="md">
      <SectionHeader level={2} id="set-q" title={say("set.q")} />
      <p className={s.muted}>{say("set.q.intro")}</p>
      <p><ExplainLink explanation={routeExplain(desk, "link")}>
        {say("set.how")}</ExplainLink></p>
      <div className={s.scroll} role="region" tabIndex={0}
        aria-label={say("set.q")}>
        <table className={s.table}>
          <thead><tr>
            <th scope="col">{say("set.q")}</th>
            <th scope="col">{say("set.q.kind")}</th>
            <th scope="col">{say("set.q.members")}</th>
            <th scope="col">{say("set.q.lead")}</th>
            <th scope="col">{say("set.q.auto")}</th>
            <th scope="col">{say("set.q.policy")}</th>
            <th scope="col">{say("set.q.kw")}</th>
            <th scope="col"><span className="visually-hidden">
              {say("set.edit")}</span></th>
          </tr></thead>
          <tbody>
            {desk.w.queues.map((q) => (
              <tr key={q.id}>
                <th scope="row">
                  <a className={s.rowLink}
                    href={deskHref("tickets", "queue", q.id)}>
                    {q.name[desk.lang]}</a></th>
                <td>{say(`core.kind.${q.kind}` as WordKey)}</td>
                <td>{q.members.map((m) => desk.who(m)).join(", ")}</td>
                <td>{desk.who(q.lead)}</td>
                <td><Explainable
                  explanation={routeExplain(desk, q.id)}>
                  {say(`set.auto.${q.auto}` as WordKey)}</Explainable></td>
                <td>{policyName(q.policyId)}</td>
                <td>{q.keywords.length === 0 ? say("set.q.noKw")
                  : q.keywords.join(", ")}</td>
                <td><button type="button"
                  className={`${b.btn} ${b.secondary}`}
                  aria-label={say("set.q.editFor",
                    { name: q.name[desk.lang] })}
                  onClick={() => setEdit(q)}>{say("set.edit")}</button>
                </td>
              </tr>))}
          </tbody>
        </table>
      </div>
      {edit === null ? <div className={s.actions}>
        <Btn onClick={() => setEdit({ ...BLANK, policyId: first })}>
          {say("set.q.add")}</Btn></div>
        : <Editor key={edit.id} desk={desk} q={edit}
          done={() => setEdit(null)} />}
    </Card>
    </div>
  );
}
