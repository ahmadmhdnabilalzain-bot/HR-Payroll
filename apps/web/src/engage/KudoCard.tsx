import { useState } from "react";
import { hrefOf } from "../demo/route";
import { canSee } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { LinkItem } from "../ui/RowLink";
import { canModerate } from "./access";
import { Pill, Problems } from "./parts";
import { useEngage } from "./useEngage";
import { hiddenOf } from "./wall";
import { REASON_MIN } from "./validate";
import { ReportPost } from "./points/ReportPost";
import { xtraOn } from "./xtra/mirror";
import type { Kudo } from "./types";
import s from "./engage.module.css";

/**
 * One recognition post: who thanked whom, for what, in their words. HR
 * can hide it with a reason (audited) and restore a hidden one. There
 * is no amount, price or points anywhere on a post.
 */
export function KudoCard(p: { k: Kudo }) {
  const e = useEngage();
  const { say, lang, nameOf, d, s: state, viewer } = e;
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [bad, setBad] = useState<string[]>([]);
  const hid = hiddenOf(state, p.k.id);
  const who = (id: string) => canSee(d, state, id)
    ? <a href={hrefOf("people", id)}>{nameOf(id)}</a> : nameOf(id);
  const open = canSee(d, state, p.k.to);
  const hide = (): void => {
    if (reason.trim().length < REASON_MIN) {
      setBad([say("kd.reasonMin", { n: REASON_MIN })]);
      return;
    }
    e.act({ type: "engage-hide", id: p.k.id, hidden: { reason:
      reason.trim(), by: viewer.me, on: e.today } }, "toast.hidden");
    setAsking(false);
  };
  return (
    // The post opens the thanked person's page when the viewer may see
    // it; otherwise it is a read-only post.
    <LinkItem data-kudo={p.k.id} data-static={open ? undefined : ""}
      href={open ? hrefOf("people", p.k.to) : undefined}>
      <Card container pad="md" className={s.kudo}
        variant={hid === undefined ? "elevated" : "flat"}>
        <div className={s.cardHead}>
          <span>{who(p.k.from)} {say("kd.thanked")} {who(p.k.to)}</span>
          <Pill>{say(`cat.${p.k.category}`)}</Pill>
        </div>
        <p className={s.kudoMsg}>{p.k.message}</p>
        <p className={s.meta}>{formatDate(p.k.on, lang)}</p>
        {xtraOn("points") && <ReportPost kudoId={p.k.id} />}
        {hid !== undefined && <p className={s.meta} role="status">
          {say("kd.hidden", { reason: hid.reason })}</p>}
        {canModerate(viewer) && (hid !== undefined ? (
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => e.act({ type: "engage-unhide", id: p.k.id },
                "toast.restored")}>{say("kd.restore")}</button>
          </div>) : asking ? (
          <div className={s.form}>
            <label className={s.field}><span>{say("kd.reason")}</span>
              <input className={s.input} value={reason}
                onChange={(x) => setReason(x.target.value)} /></label>
            <Problems list={bad} />
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={hide}>{say("kd.hideYes")}</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => setAsking(false)}>{say("sv.cancel")}</button>
            </div>
          </div>) : (
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setAsking(true)}>{say("kd.hide")}</button>
          </div>))}
      </Card>
    </LinkItem>
  );
}
