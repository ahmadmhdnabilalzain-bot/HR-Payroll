import { useState } from "react";
import { addDays } from "@payroll/engine";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { liveCase, mayRun } from "./model";
import { CATEGORIES, type Category } from "./state";
import { useS } from "./text";
import { CAT_KEY } from "./words";
import s from "./suspension.module.css";

/** `#/suspension/new`: HR opens a suspension for the General manager. */
export function NewSuspension() {
  const x = useS();
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const today = data.people.asOf;
  const [who, setWho] = useState("");
  const [cat, setCat] = useState<Category>("investigation");
  const [start, setStart] = useState(today);
  const [review, setReview] = useState(addDays(today, 14));
  const [note, setNote] = useState("");
  const me = personFor(data, state.role);
  const people = data.people.people().filter((p) => p.id !== me);
  const clash = who !== "" && liveCase(state.suspCases, who) !== undefined;
  const order = review < start;
  const ok = who !== "" && !clash && !order && start !== "" && review !== "";
  if (!mayRun(data, state, "")) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={x("newTitle")} />
        <p className={s.note} role="status">{x("outside")}</p>
        <PageFoot />
      </section>
    );
  }
  return (
    <form className={`${s.page} ${s.frame}`} aria-labelledby="sn-h"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        const id = `susp-${state.suspSeq}`;
        dispatch({ type: "susp-open", draft: { employeeId: who,
          category: cat, start, review, note, on: today, by: me } });
        toast.show(x("toastOpened"));
        navigate("suspension", id);
      }}>
      <PageHead id="sn-h" title={x("newTitle")} lede={x("lede")}
        back={{ label: x("back"), href: hrefOf("suspension") }} />
      <div className={s.field}>
        <label className={s.label} htmlFor="susp-who">{x("fPerson")}</label>
        <select id="susp-who" className={s.input} value={who}
          onChange={(e) => setWho(e.target.value)}>
          <option value="">{x("fChoose")}</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>{p.name[lang]}</option>))}
        </select>
      </div>
      <div className={s.field}>
        <label className={s.label} htmlFor="susp-cat">{x("fCategory")}
        </label>
        <select id="susp-cat" className={s.input} value={cat}
          onChange={(e) => setCat(e.target.value as Category)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{x(CAT_KEY[c])}</option>))}
        </select>
      </div>
      <div className={s.field}>
        <label className={s.label} htmlFor="susp-start">{x("fStart")}
        </label>
        <input id="susp-start" className={s.input} type="date"
          value={start} onChange={(e) => setStart(e.target.value)} />
      </div>
      <div className={s.field}>
        <label className={s.label} htmlFor="susp-rev">{x("fReview")}
        </label>
        <input id="susp-rev" className={s.input} type="date"
          value={review} onChange={(e) => setReview(e.target.value)} />
      </div>
      <div className={s.field}>
        <label className={s.label} htmlFor="susp-note">{x("fNote")}
        </label>
        <textarea id="susp-note" className={s.area} value={note}
          onChange={(e) => setNote(e.target.value)} />
      </div>
      {clash && <p className={s.note} role="status">{x("fClash")}</p>}
      {order && <p className={s.note} role="status">{x("fOrder")}</p>}
      <div className={s.row}>
        <button type="submit" disabled={!ok}
          className={`${b.btn} ${b.primary}`}>{x("fSubmit")}</button>
      </div>
      <PageFoot />
    </form>
  );
}
