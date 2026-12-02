import { useState } from "react";
import { hrefOf } from "../demo/route";
import { buttonClass } from "../ui/Button";
import { Card } from "../ui/kit";
import { LinkItem } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Block, Chip } from "./Bits";
import { isIso } from "./dates";
import type { Obligation } from "./model";
import type { Contracts } from "./useContracts";
import type { WordKey } from "./words";
import { contractOf, obStatus } from "./world";
import s from "./contracts.module.css";

/** One obligation: its words, its status and the done / reopen button. */
export function ObRow(p: { c: Contracts; o: Obligation;
  withContract: boolean }) {
  const { c, o } = p;
  const { say } = c;
  const k = contractOf(c.st, o.contractId);
  const stt = obStatus(o, c.today);
  const href = hrefOf("contracts", "contract", o.contractId, "obligations");
  const open = k !== undefined && k.stored !== "ended" &&
    k.stored !== "declined" && k.stored !== "renewed";
  return (
    <LinkItem href={href} className={s.row}>
      <div className={s.rowMain}>
        <a href={href} className={s.tap}><strong>{o.title}</strong></a>
        {p.withContract && k !== undefined && <span>{k.ref} {c.title(k)}
        </span>}
        <span className={s.muted}>{say("ob.line", { who: c.who(o.ownerId),
          day: c.day(o.dueOn) })}</span>
      </div>
      <div className={s.rowSide}>
        <Chip state={stt} label={say(`ob.${stt}` as WordKey)} />
        {c.canWork && open && <button type="button"
          className={buttonClass("secondary")}
          onClick={() => c.act({ type: o.done ? "con-ob-reopen"
            : "con-ob-done", id: o.id, by: c.me, on: c.today })}>
          {say(o.done ? "ob.reopen" : "ob.markDone")}</button>}
      </div>
    </LinkItem>
  );
}

/** The obligations of one contract and the form to add one. */
export function ObPanel(p: { c: Contracts; id: string }) {
  const { c } = p;
  const { say, st } = c;
  const toast = useToast();
  const k = contractOf(st, p.id)!;
  const rows = st.obligations.filter((o) => o.contractId === p.id);
  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState(k.ownerId);
  const [due, setDue] = useState(k.endOn);
  const ok = title.trim() !== "" && isIso(due);
  const open = k.stored !== "ended" && k.stored !== "declined" &&
    k.stored !== "renewed";
  return (
    <>
      <p className={s.muted}>{say("ob.intro")}</p>
      {rows.length === 0 && <p className={s.muted}>{say("ob.none")}</p>}
      <Card pad="none">
        <ul className={s.list}>
          {rows.map((o) => <ObRow key={o.id} c={c} o={o}
            withContract={false} />)}
        </ul>
      </Card>
      {c.canWork && open && (
        <Block id="ob-add" title={say("ob.addTitle")}>
        <form className={s.form} onSubmit={(e) => { e.preventDefault();
          if (!ok) return;
          c.act({ type: "con-ob-add", contractId: k.id, title,
            ownerId: owner, dueOn: due, by: c.me, on: c.today });
          toast.show(say("ob.added")); setTitle(""); }}>
          <label className={s.field}>{say("ob.what")}
            <input value={title} onChange={(e) =>
              setTitle(e.target.value)} /></label>
          <div className={s.grid2}>
            <label className={s.field}>{say("ob.owner")}
              <select value={owner} onChange={(e) =>
                setOwner(e.target.value)}>
                {c.data.people.people().map((x) => <option key={x.id}
                  value={x.id}>{x.name[c.lang]}</option>)}
              </select></label>
            <label className={s.field}>{say("ob.due")}
              <input type="date" value={due} dir="ltr" onChange={(e) =>
                setDue(e.target.value)} /></label>
          </div>
          <div className={s.actions}>
            <button type="submit" className={buttonClass("primary")}
              disabled={!ok}>{say("ob.add")}</button>
          </div>
        </form>
        </Block>)}
    </>
  );
}
