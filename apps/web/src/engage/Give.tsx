import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { canGive } from "./access";
import { NotAvailable, Page, Problems } from "./parts";
import { staffOf } from "./people";
import { useEngage } from "./useEngage";
import { KUDO_MAX, kudoProblems, tell } from "./validate";
import { KUDO_CATEGORIES, type KudoCategory } from "./types";
import { POINT_CHOICES } from "./points/types";
import { allowanceLeft } from "./points/model";
import { xtraOn } from "./xtra/mirror";
import s from "./engage.module.css";

/**
 * `#/engage/give`: thank a colleague, in a few words, under one of the
 * categories. The form says up front that recognition has no cash value
 * and refuses a message that puts one on it.
 */
export function Give() {
  const e = useEngage();
  const { say, viewer } = e;
  const [to, setTo] = useState("");
  const [cat, setCat] = useState<KudoCategory>("teamwork");
  const [message, setMessage] = useState("");
  const [points, setPoints] = useState(0);
  const [bad, setBad] = useState<string[]>([]);
  if (!canGive(viewer)) return <NotAvailable />;
  const people = staffOf(e.d).filter((x) => x.id !== viewer.me)
    .sort((a, c) => a.name.en.localeCompare(c.name.en));
  const withPoints = xtraOn("points");
  const left = allowanceLeft(e.s.xpoints, viewer.me, e.today);
  const send = (): void => {
    const kudo = { from: viewer.me, to, category: cat, message:
      message.trim(), on: e.today };
    const list = tell(say, kudoProblems(kudo));
    setBad(list);
    if (list.length > 0) return;
    // The post's id is the next one the engage reducer will make.
    const kudoId = `kd-new-${String(e.s.engage.next)}`;
    e.act({ type: "engage-kudo", kudo }, "toast.given");
    if (withPoints && points > 0) {
      e.dispatch({ type: "points-grant", kudoId, from: viewer.me, to,
        points, today: e.today });
    }
    navigate("engage", "wall");
  };
  return (
    <Page id="eg-give" title={say("gv.title")} lede={say("gv.lede")}
      back={{ label: say("wl.title"), href: hrefOf("engage", "wall") }}>
      <div className={s.form}>
        <label className={s.field}><span>{say("gv.to")}</span>
          <select className={s.input} value={to}
            onChange={(x) => setTo(x.target.value)}>
            <option value="">{say("gv.choose")}</option>
            {people.map((x) => <option key={x.id} value={x.id}>
              {x.name[e.lang]}</option>)}
          </select></label>
        <fieldset className={s.fieldset}>
          <legend>{say("gv.cat")}</legend>
          <div className={`${b.seg} ${b.segWrap}`}
            role="group" aria-label={say("gv.cat")}>
            {KUDO_CATEGORIES.map((c) => (
              <button key={c} type="button" aria-pressed={cat === c}
                className={b.segItem}
                onClick={() => setCat(c)}>{say(`cat.${c}`)}</button>))}
          </div>
        </fieldset>
        <label className={s.field}><span>{say("gv.msg")}</span>
          <textarea className={s.input} rows={4} maxLength={KUDO_MAX + 40}
            value={message} onChange={(x) => setMessage(x.target.value)} />
        </label>
        <p className={s.meta}><small>{say("gv.nocash", { n: message.length,
          max: KUDO_MAX })}</small></p>
        {withPoints && (
          <fieldset className={s.fieldset}>
            <legend>{say("gv.points", { n: left })}</legend>
            <div className={`${b.seg} ${b.segWrap}`} role="group"
              aria-label={say("gv.points", { n: left })}>
              {[0, ...POINT_CHOICES].map((n) => (
                <button key={n} type="button" aria-pressed={points === n}
                  className={b.segItem} disabled={n > left}
                  onClick={() => setPoints(n)}>
                  {n === 0 ? say("gv.noPoints") : `${String(n)}`}
                </button>))}
            </div>
          </fieldset>
        )}
      </div>
      <Problems list={bad} />
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={send}>{say("gv.send")}</button>
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("engage", "wall")}>{say("sv.cancel")}</a>
      </div>
    </Page>
  );
}
