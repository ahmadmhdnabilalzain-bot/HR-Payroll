import { useState } from "react";
import { buttonClass } from "../ui/Button";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Block } from "./Bits";
import { LINK_KINDS, type LinkKind } from "./model";
import { documentsPort, linkText, portFor, type RecordPort }
  from "./ports";
import type { Contracts } from "./useContracts";
import type { WordKey } from "./words";
import { contractOf } from "./world";
import s from "./contracts.module.css";

/** A search box over a port and the matches, each a button; or, when the
 * other module is off, one free-text box. The caller says what a pick
 * or a typed text does. */
function Picker(p: { c: Contracts; port: RecordPort; label: string;
  freeLabel: string; addLabel: string; on: (id: string, text: string) =>
    void }) {
  const { c, port } = p;
  const [q, setQ] = useState("");
  const [free, setFree] = useState("");
  if (!port.present) {
    return (
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        if (free.trim() === "") return; p.on("", free); setFree(""); }}>
        <label className={s.field}>{p.freeLabel}
          <input value={free} onChange={(e) => setFree(e.target.value)} />
        </label>
        <div className={s.actions}>
          <button type="submit" className={buttonClass("primary")}
            disabled={free.trim() === ""}>{p.addLabel}</button>
        </div>
      </form>
    );
  }
  const found = port.search(c.host, q);
  return (
    <div className={s.form}>
      <label className={s.field}>{p.label}
        <input value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {found.length === 0 && <p className={s.muted}>
        {c.say("pick.none")}</p>}
      <ul className={s.list}>
        {found.map((x) => (
          <li key={x.id} className={s.row}>
            <div className={s.rowMain}><span>{x.label}</span></div>
            <button type="button" className={buttonClass("secondary")}
              onClick={() => p.on(x.id, x.label)}>{p.addLabel}</button>
          </li>))}
      </ul>
    </div>
  );
}

/** Documents kept with the contract: the Documents module's records when
 * it is on, a written file name when it is not. No file is uploaded. */
export function Attachments(p: { c: Contracts; id: string }) {
  const { c } = p;
  const { say, st } = c;
  const toast = useToast();
  const k = contractOf(st, p.id)!;
  const port = documentsPort();
  const rows = st.attachments.filter((x) => x.contractId === p.id);
  const open = k.stored !== "ended" && k.stored !== "declined" &&
    k.stored !== "renewed";
  return (
    <>
      <p className={s.muted}>{say(port.present ? "doc.intro"
        : "doc.introFree")}</p>
      {rows.length === 0 && <p className={s.muted}>{say("doc.none")}</p>}
      {rows.length > 0 && <Card pad="none"><ul className={s.list}>
        {rows.map((x) => {
          const href = port.present && x.docId !== ""
            ? port.href(x.docId) : null;
          const name = port.present && x.docId !== ""
            ? port.label(c.host, x.docId) ?? x.name : x.name;
          return (
            <li key={x.id} className={s.row}>
              <div className={s.rowMain}>
                {href === null ? <strong>{name}</strong>
                  : <a href={href}><strong>{name}</strong></a>}
                <span className={s.muted}>{say("doc.line", {
                  who: c.who(x.by), day: c.day(x.on) })}</span>
              </div>
              {c.canWork && <button type="button"
                className={buttonClass("secondary")}
                onClick={() => c.act({ type: "con-doc-remove", id: x.id,
                  by: c.me, on: c.today })}>{say("doc.remove")}</button>}
            </li>);
        })}
      </ul></Card>}
      {c.canWork && open && <Picker c={c} port={port}
        label={say("doc.search")} freeLabel={say("doc.free")}
        addLabel={say("doc.add")} on={(id, text) => {
          c.act({ type: "con-doc-add", contractId: k.id, docId: id,
            name: text, by: c.me, on: c.today });
          toast.show(say("doc.added"));
        }} />}
    </>
  );
}

/** Links to a CRM deal, a purchase order and a supplier. */
export function Links(p: { c: Contracts; id: string }) {
  const { c } = p;
  const { say, st } = c;
  const toast = useToast();
  const k = contractOf(st, p.id)!;
  const open = k.stored !== "ended" && k.stored !== "declined" &&
    k.stored !== "renewed";
  return (
    <>
      <p className={s.muted}>{say("lnk.intro")}</p>
      {LINK_KINDS.map((kind: LinkKind) => {
        const port = portFor(kind);
        const rows = st.links.filter((x) => x.contractId === p.id &&
          x.kind === kind);
        return (
          <Block key={kind} id={`lnk-${kind}`}
            title={say(`lnk.${kind}` as WordKey)}>
            {rows.length === 0 && <p className={s.muted}>
              {say("lnk.none")}</p>}
            <ul className={s.list}>
              {rows.map((x) => {
                const href = port.present && x.refId !== ""
                  ? port.href(x.refId) : null;
                const text = linkText(c.host, kind, x.refId, x.text);
                return (
                  <li key={x.id} className={s.row}>
                    <div className={s.rowMain}>
                      {href === null ? <strong>{text}</strong>
                        : <a href={href}><strong>{text}</strong></a>}
                      <span className={s.muted}>{say(port.present
                        ? "lnk.picked" : "lnk.written")}</span>
                    </div>
                    {c.canWork && <button type="button"
                      className={buttonClass("secondary")}
                      onClick={() => c.act({ type: "con-link-remove",
                        id: x.id, by: c.me, on: c.today })}>
                      {say("lnk.remove")}</button>}
                  </li>);
              })}
            </ul>
            {c.canWork && open && <Picker c={c} port={port}
              label={say(`lnk.search.${kind}` as WordKey)}
              freeLabel={say(`lnk.free.${kind}` as WordKey)}
              addLabel={say("lnk.add")} on={(id, text) => {
                c.act({ type: "con-link-add", contractId: k.id, kind,
                  refId: id, text, by: c.me, on: c.today });
                toast.show(say("lnk.added"));
              }} />}
          </Block>);
      })}
    </>
  );
}
