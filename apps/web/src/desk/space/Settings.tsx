import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { Money } from "../../ui/Money";
import { useDo } from "../ui";
import s from "../desk.module.css";
import { DAYS, enterable, IDEA, type Picture } from "./model";
import { useWords } from "./words";

const whole = (t: string, max: number): number | null => {
  const m = /^\d{1,7}$/.exec(t.trim());
  return m === null || Number(t.trim()) > max ? null : Number(t.trim());
};

/** Fils from "1500" or "1500.50", no floats; null when not an amount. */
export function filsOfText(t: string): bigint | null {
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(t.trim());
  return m === null ? null
    : BigInt(m[1]!) * 100n + BigInt((m[2] ?? "").padEnd(2, "0") || "0");
}

const Btn = (p: { label: string; onClick(): void }) => (
  <button type="button" className={`${b.btn} ${b.secondary}`}
    onClick={p.onClick}>{p.label}</button>);

/** What the company enters: desks, spare share, desk cost, office days. */
export function Settings(p: { pic: Picture }) {
  const say = useWords();
  const act = useDo();
  const { lang } = useLocale();
  const pic = p.pic;
  const [zone, setZone] = useState(pic.zones[0]?.id ?? "");
  const [desks, setDesks] = useState("");
  const [buf, setBuf] = useState("");
  const [cost, setCost] = useState("");
  const teams = enterable(pic);
  const [team, setTeam] = useState(teams[0]?.dept ?? "");
  const [pct, setPct] = useState<string[]>(DAYS.map(() => "100"));
  const [err, setErr] = useState("");
  const done = (said: string, f: Parameters<typeof act.log>[0]): void => {
    setErr("");
    act.log(f, said);
  };
  const setZ = (): void => {
    const n = whole(desks, 5000);
    if (n === null) return setErr(say("z.err"));
    setDesks("");
    done(say("z.said"), { idea: IDEA, kind: "zone-set", ref: zone,
      data: { desks: n } });
  };
  const setB = (): void => {
    const n = whole(buf, 100);
    if (n === null) return setErr(say("st.bufferErr"));
    setBuf("");
    done(say("st.bufferSaid"), { idea: IDEA, kind: "buffer-set",
      ref: "company", data: { pct: n } });
  };
  const setC = (): void => {
    const v = filsOfText(cost);
    if (v === null || v === 0n) return setErr(say("st.costErr"));
    setCost("");
    done(say("st.costSaid"), { idea: IDEA, kind: "cost-set",
      ref: "company", data: { fils: Number(v) } });
  };
  const setP = (): void => {
    const n = pct.map((x) => whole(x, 100));
    if (n.some((x) => x === null)) return setErr(say("st.patErr"));
    done(say("st.patSaid"), { idea: IDEA, kind: "pattern-set", ref: team,
      data: Object.fromEntries(n.map((x, i) => [`d${String(i)}`, x!])) });
  };
  return (
    <Card as="section" labelledBy="space-set" pad="md">
      <SectionHeader level={2} id="space-set" title={say("sec.set")} />
      <div className={s.form}>
        <div className={s.row}>
          <label className={s.field}>{say("z.pick")}
            <select className={s.input} value={zone}
              onChange={(e) => setZone(e.target.value)}>
              {pic.zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name[lang]}, {z.site}</option>))}
            </select></label>
          <label className={s.field}>{say("z.count")}
            <input className={s.input} inputMode="numeric" value={desks}
              onChange={(e) => setDesks(e.target.value)} /></label>
          <Btn label={say("z.set")} onClick={setZ} />
        </div>
        <div className={s.row}>
          <label className={s.field}>{say("st.buffer")}
            <input className={s.input} inputMode="numeric" value={buf}
              onChange={(e) => setBuf(e.target.value)} /></label>
          <Btn label={say("st.bufferSet")} onClick={setB} />
        </div>
        <p className={s.muted}>{say("st.bufferNow", { pct: pic.bufferPct,
          src: say(`st.src.${pic.bufferSource}`) })}</p>
        <div className={s.row}>
          <label className={s.field}>{say("st.cost")}
            <input className={s.input} inputMode="decimal" value={cost}
              onChange={(e) => setCost(e.target.value)} /></label>
          <Btn label={say("st.costSet")} onClick={setC} />
        </div>
        <p className={s.muted}>{pic.deskCost === null
          ? say("st.costNone") : <>{say("st.costNow")}{" "}
            <Money value={pic.deskCost} size="sm" /></>}</p>
        {teams.length === 0 ? <p className={s.muted}>
          {say("st.patNone")}</p> : (
          <>
            <p className={s.muted}>{say("st.pattern")}</p>
            <div className={s.row}>
              <label className={s.field}>{say("st.patTeam")}
                <select className={s.input} value={team}
                  onChange={(e) => setTeam(e.target.value)}>
                  {teams.map((t) => (
                    <option key={t.dept} value={t.dept}>
                      {t.name[lang]}</option>))}
                </select></label>
              {DAYS.map((d) => (
                <label key={d} className={s.field}>
                  {say(`d.${String(d)}`)}
                  <input className={s.input} inputMode="numeric"
                    value={pct[d]} onChange={(e) => setPct(pct.map((v, i) =>
                      i === d ? e.target.value : v))} /></label>))}
              <Btn label={say("st.patSet")} onClick={setP} />
            </div>
          </>)}
        {err !== "" && <p className={s.warn} role="alert">{err}</p>}
      </div>
    </Card>
  );
}
