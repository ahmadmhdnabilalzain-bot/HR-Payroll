import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { AmountInput, Amt, Note, Page, tryAmt, Tabs } from "./Bits";
import { Card } from "../ui/kit";
import type { Method } from "./model";
import { monthOf } from "./months";
import { unrunMonths, whyNotDispose } from "./rules";
import type { Assets } from "./useAssets";
import { accumulatedOf, assetOf } from "./world";
import s from "./assets.module.css";

/** `#/assets/<id>/dispose`: date, proceeds and method. One journal. */
export function DisposeForm(p: { a: Assets; id: string }) {
  const { a } = p;
  const { say, w, state } = a;
  const toast = useToast();
  const x = assetOf(w, p.id);
  const [date, setDate] = useState(a.today);
  const [proceeds, setProceeds] = useState("0.00");
  const [method, setMethod] = useState<Method>("sold");
  const [err, setErr] = useState("");
  if (x === undefined) {
    return <Page title={say("reg.title")}><Tabs at="register" say={say} />
      <p className={s.muted}>{say("asset.gone")}</p></Page>;
  }
  const n = tryAmt(proceeds);
  const why = n === null ? null
    : whyNotDispose(state, x.id, date, n, method, a.today);
  const unrun = /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? unrunMonths(w, x.id, monthOf(date)) : [];
  const nbv = x.cost - accumulatedOf(w, x);
  const result = n === null ? null : n - nbv;
  const save = (): void => {
    if (n === null) { setErr(say("form.badFigure")); return; }
    if (why !== null) { setErr(a.why(why)); return; }
    a.act({ type: "fa-dispose", id: x.id, date, proceeds: n, method,
      by: a.me, on: a.today });
    toast.show(say("disp.done"));
    navigate("assets", x.id);
  };
  return (
    <Page title={say("disp.title", { tag: x.tag })}>
      <Tabs at="register" say={say} />
      <p className={s.muted}>{say("disp.intro")}</p>
      <Card container pad="md"><div className={s.form}>
        <div className={s.grid2}>
          <label className={s.field}>{say("disp.date")}
            <input type="date" value={date}
              onChange={(e) => setDate(e.target.value)} /></label>
          <label className={s.field}>{say("disp.method")}
            <select value={method} onChange={(e) =>
              setMethod(e.target.value as Method)}>
              <option value="sold">{say("method.sold")}</option>
              <option value="scrapped">{say("method.scrapped")}</option>
            </select></label>
        </div>
        <AmountInput label={say("disp.proceeds")} value={proceeds}
          onChange={setProceeds} />
        <Note>{say("disp.nbvNow")} <Amt n={nbv} />
          {result !== null && <> {say(result >= 0 ? "disp.wouldGain"
            : "disp.wouldLoss")} <Amt n={Math.abs(result)} /></>}</Note>
        {unrun.length > 0 && <Note linked>
          {say("why.unrun-months")} {unrun.map((m) => a.month(m))
            .join(", ")} <a href={hrefOf("assets", "run")}>
            {say("tab.run")}</a></Note>}
        <Note>{say("disp.postNote")}</Note>
        {err !== "" && <p className={s.error} role="alert">{err}</p>}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={save}>{say("disp.save")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("assets", x.id)}>{say("cancel")}</a>
        </div>
      </div></Card>
    </Page>
  );
}
