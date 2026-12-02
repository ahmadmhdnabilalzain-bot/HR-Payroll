import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { WHISTLE_CATEGORIES, WHISTLE_DEMO_NOTICE } from "./data";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { Banner, css as s, dayText, Notice, OutsideFrame } from "./parts";
import { useStore } from "./store";
import { intelStore } from "./state";
import { DEMO_KEYS, whistlePort, type CaseView } from "./whistle";

/**
 * `#/intel/report`: the page where anyone raises a concern. It lives
 * outside the app's shell, it asks nothing about the person, and it
 * reads the demo's data only for the company's name and the day. It
 * never calls the audit trail: nothing about the reporter is recorded
 * anywhere. The reporter keeps a key; the key is the only way back.
 *
 * DEMO ONLY: see the notice. Real anonymity needs its own backend and a
 * security review before it is called anonymous.
 */
export function ReportPage() {
  const { t } = useLocale();
  const { data } = useDemo();
  const on = useStore(intelStore).settings.flags.whistle;
  const day = data.people.asOf;
  return (
    <OutsideFrame company={data.companyName.en}
      title={t("swIntelPeople.reportRaise")}
      state={{ word: on ? t("swW2A.reportStateOpen")
        : t("swIntelPeople.reportOffTitle"),
      tone: on ? "success" : "warning" }}
      sub={t("swW2A.reportSub")}>
      <Banner>{WHISTLE_DEMO_NOTICE}</Banner>
      {!on ? <Notice strong title={t("swIntelPeople.reportOffTitle")}>
        {t("swIntelPeople.reportOffBody")}</Notice> : (
        <>
          <p className={s.body}>{t("swIntelPeople.reportIntro")}</p>
          <New day={day} />
          <Check day={day} />
        </>)}
    </OutsideFrame>
  );
}

function New(p: { day: string }) {
  const { t } = useLocale();
  const [cat, setCat] = useState("");
  const [text, setText] = useState("");
  const [key, setKey] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  if (key !== null) {
    return (
      <Card container>
        <div className={s.section}>
          <SectionHeader level={2} title={t("swIntelPeople.reportYourKey")} />
          <p className={s.keyBox} data-testid="case-key">{key}</p>
          <p className={s.body}>{t("swIntelPeople.reportKeyNote")}</p>
          <label className={s.check}>
            <input type="checkbox" checked={saved}
              onChange={(e) => setSaved(e.target.checked)} />
            <span>{t("swIntelPeople.reportKeySaved")}</span></label>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => { void navigator.clipboard?.writeText(key); }}>
              {t("swIntelPeople.reportCopyKey")}</button>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!saved} onClick={() => {
                setKey(null); setSaved(false); setText(""); setCat("");
              }}>{t("swIntelPeople.reportDone")}</button>
          </div>
        </div>
      </Card>);
  }
  return (
    <Card container><form onSubmit={(e) => {
      e.preventDefault();
      if (cat === "" || text.trim() === "") return;
      void whistlePort.open(cat, text.trim(), p.day).then((r) =>
        setKey(r.key));
    }}>
      <div className={s.form}>
        <SectionHeader level={2} title={t("swW2A.reportYourConcern")} />
        <label className={s.field}>{t("swIntelPeople.reportAbout")}
          <select className={s.input} value={cat}
            onChange={(e) => setCat(e.target.value)}>
            <option value="">{t("swIntelPeople.reportChooseOne")}</option>
            {WHISTLE_CATEGORIES.map((c) => <option key={c.id} value={c.id}>
              {c.label}</option>)}
          </select></label>
        <label className={s.field}>{t("swIntelPeople.reportWhat")}
          <textarea className={`${s.input} ${s.area}`} value={text}
            onChange={(e) => setText(e.target.value)} /></label>
        <p className={s.muted}>{t("swIntelPeople.reportLeaveOut")}</p>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={cat === "" || text.trim() === ""}>
            {t("swW2A.reportSendConcern")}</button>
        </div>
      </div>
    </form></Card>
  );
}

function Check(p: { day: string }) {
  const { t } = useLocale();
  const [key, setKey] = useState("");
  const [view, setView] = useState<CaseView | null | undefined>(undefined);
  const [text, setText] = useState("");
  const load = async (): Promise<void> => {
    setView(await whistlePort.read(key));
  };
  return (
    <Card container>
      <div className={s.section}>
      <SectionHeader level={2} title={t("swIntelPeople.reportCheck")} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        void load();
      }}>
        <label className={s.field}>{t("swIntelPeople.reportYourKey")}
          <input className={`${s.input} ${s.mono}`} value={key}
            autoComplete="off" onChange={(e) => setKey(e.target.value)} />
        </label>
        <p className={s.muted}>{t("swIntelPeople.reportDemoKeys",
          { keys: DEMO_KEYS.join(t("swIntelPeople.reportOr")) })}</p>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.secondary}`}
            disabled={key.trim() === ""}>
            {t("swIntelPeople.reportOpenCase")}</button>
        </div>
      </form>
      {view === null && <p role="alert">{t("swIntelPeople.reportNoMatch")}</p>}
      {view !== null && view !== undefined && (
        <div className={s.section}>
          <p className={s.muted}>{t("swIntelPeople.reportCaseLine", {
            id: view.id, category: view.category,
            status: view.status })}</p>
          <ul className={s.thread}>
            {view.thread.map((m, n) => (
              <Card as="li" key={n} informational pad="sm"
                variant={m.from === "reporter" ? "tinted" : "flat"}>
                <span className={s.who}>{t("swIntelPeople.concernsWho", {
                  who: m.from === "reporter"
                    ? t("swIntelPeople.reportWhoYou")
                    : m.from === "hr" ? t("swIntelPeople.concernsWordHr")
                      : m.from === "reviewer"
                        ? t("swIntelPeople.concernsWordReviewer")
                        : m.from === "gm" ? t("swIntelPeople.concernsWordGm")
                          : t("swIntelPeople.concernsWordChair"),
                  date: dayText(m.on) })}</span>
                <span>{m.text}</span>
              </Card>))}
          </ul>
          {view.status !== "closed" && (
            <form className={s.form} onSubmit={(e) => {
              e.preventDefault();
              if (text.trim() === "") return;
              void whistlePort.reply(key, text.trim(), p.day)
                .then(() => { setText(""); return load(); });
            }}>
              <label className={s.field}>
                {t("swIntelPeople.concernsYourReply")}
                <textarea className={`${s.input} ${s.area}`} value={text}
                  onChange={(e) => setText(e.target.value)} /></label>
              <div className={s.row}>
                <button type="submit" className={`${b.btn} ${b.primary}`}
                  disabled={text.trim() === ""}>
                  {t("swIntelPeople.reportSendReply")}</button>
              </div>
            </form>)}
        </div>)}
      </div>
    </Card>
  );
}
