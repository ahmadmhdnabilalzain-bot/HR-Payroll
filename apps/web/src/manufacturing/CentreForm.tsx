import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { plainAmt, tryAmt, whole } from "./amount";
import { AmountInput, crumb, Page, Tabs, WhyLine } from "./Bits";
import { CODE } from "./rules";
import type { Mfg } from "./useMfg";
import { centreOf } from "./world";
import s from "./mfg.module.css";

/** `#/mfg/routings/wc/new` and `#/mfg/routings/wc/<id>`. */
export function CentreForm(p: { st: Mfg; id: string }) {
  const { st } = p;
  const { say, m } = st;
  const toast = useToast();
  const was = centreOf(m, p.id);
  const [f, setF] = useState({ code: was?.code ?? "", name: was?.name ?? "",
    nameAr: was?.nameAr ?? "", mins: String(was?.minutesPerDay ?? 480),
    lab: plainAmt(was?.labourPerHour ?? 0),
    ovh: plainAmt(was?.overheadPerHour ?? 0) });
  const set = (k: keyof typeof f, v: string): void => setF({ ...f, [k]: v });
  if (p.id !== "" && was === undefined) {
    return <Page title={say("wc.title")}><Tabs at="routings" say={say} />
      <p className={s.muted}>{say("part.gone")}</p></Page>;
  }
  const code = f.code.trim().toUpperCase();
  const mins = whole(f.mins);
  const lab = tryAmt(f.lab);
  const ovh = tryAmt(f.ovh);
  const taken = m.centres.some((c) => c.code === code && c.id !== p.id);
  const bad = !CODE.test(code) || taken || f.name.trim() === "" ||
    mins < 1 || mins > 1440 || lab === null || ovh === null;
  const save = (): void => {
    if (bad || !st.canWork || lab === null || ovh === null) return;
    const fields = { code, name: f.name, nameAr: f.nameAr,
      minutesPerDay: mins, labourPerHour: lab, overheadPerHour: ovh };
    if (was === undefined) {
      st.act({ type: "mfg-wc-add", fields, by: st.me, on: st.today });
      toast.show(say("wc.added"));
    } else {
      st.act({ type: "mfg-wc-edit", id: was.id, fields, by: st.me });
      toast.show(say("wc.saved"));
    }
    navigate("mfg", "routings");
  };
  return (
    <Page title={say(was === undefined ? "wc.addTitle" : "wc.editTitle")}>
      <Tabs at="routings" say={say} />
      {crumb(st, "wc.back", ["routings"])}
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        save(); }}>
        <label className={s.field}>{say("wc.code")}
          <input value={f.code} dir="ltr" onChange={(e) =>
            set("code", e.target.value)} /></label>
        <label className={s.field}>{say("wc.name")}
          <input value={f.name} onChange={(e) =>
            set("name", e.target.value)} /></label>
        <label className={s.field}>{say("wc.nameAr")}
          <input value={f.nameAr} dir="rtl" onChange={(e) =>
            set("nameAr", e.target.value)} /></label>
        <label className={s.field}>{say("wc.mins")}
          <input value={f.mins} inputMode="numeric" dir="ltr"
            onChange={(e) => set("mins", e.target.value)} /></label>
        <AmountInput label={say("wc.labour")} value={f.lab}
          onChange={(v) => set("lab", v)} />
        <AmountInput label={say("wc.overhead")} value={f.ovh}
          onChange={(v) => set("ovh", v)} />
        <WhyLine why={bad && f.code !== "" ? "part-bad" : null} say={say} />
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={bad}>{say("cmn.save")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("mfg", "routings")}>{say("cmn.cancel")}</a></div>
      </form>
    </Page>
  );
}
