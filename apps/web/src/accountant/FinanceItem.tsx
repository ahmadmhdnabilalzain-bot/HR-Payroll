import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { ItemBody } from "./ItemBody";
import { Thread } from "./Thread";
import { useWork } from "./useWork";
import s from "./accountant.module.css";

/** `#/accountant/item/<id>`: a shared item as the accountant sees it,
 * with the thread, where the finance officer replies and resolves. */
export function FinanceItem(p: { id: string }) {
  const { state } = useDemo();
  const say = useWork().say;
  const x = state.acctShares.find((h) => h.id === p.id);
  const back = (
    <a className={`${b.btn} ${b.secondary} ${s.tap}`}
      href={hrefOf("accountant")}>{say("back")}</a>);
  if (x === undefined) {
    return (
      <div className={s.page}>
        <p className={s.note} role="status">{say("i.gone")}</p>
        <div className={s.acts}>{back}</div>
      </div>
    );
  }
  return (
    <div className={s.page}>
      <div className={s.acts}>{back}</div>
      <p className={s.note}>{say("sh.by", { name: x.stamp.by,
        date: x.stamp.on })}{x.note === "" ? "" : `. ${x.note}`}</p>
      <ItemBody share={x} />
      <Thread shareId={x.id} side="finance" />
    </div>
  );
}
