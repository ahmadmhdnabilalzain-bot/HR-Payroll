import { useState } from "react";
import { PageHead } from "../../ui/templates";
import { useLocale } from "../../i18n/LocaleProvider";
import { useToast } from "../../ui/Toast";
import b from "../../ui/button.module.css";
import { ADDRESS_SHAPE } from "./channel";
import { Banner, Block, useEmailView } from "./common";
import { KIND_NAME } from "./copy";
import { prefOf, quietOk, type PrefChange } from "./state";
import { EMAIL_KINDS } from "./templates";
import s from "./email.module.css";

/** `#/notify-email/mine`: my address, kinds, language, quiet hours. */
export function MyEmail() {
  const v = useEmailView();
  const toast = useToast();
  const { t: tl } = useLocale();
  const { ne, lang, t, dispatch, by, me } = v;
  const pref = prefOf(ne, me);
  const [addr, setAddr] = useState(pref.address ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState(pref.quiet);
  const [qerr, setQerr] = useState(false);
  const set = (change: PrefChange) => dispatch({ type:
    "notify-email-pref", by, employeeId: me, change });
  return (
    <div className={s.page}>
      <PageHead title={t("mineTitle")} lede={t("mineLede")} />
      <Banner />
      {!ne.enabled && <p className={s.muted}>{t("companyOff")}</p>}
      <Block title={t("myAddress")}>
        <label className={s.field}>{t("myAddress")}
          <input value={addr} dir="ltr" placeholder={v.person?.email ?? ""}
            onChange={(e) => setAddr(e.target.value)} /></label>
        <p className={s.muted}>{t("addressHelp")}</p>
        {err !== null && <p className={s.error} role="alert">{err}</p>}
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              const a = addr.trim();
              if (a !== "" && !ADDRESS_SHAPE.test(a)) {
                return setErr(t("badAddress"));
              }
              setErr(null);
              set({ t: "address", address: a === "" ? null : a });
              toast.show(t("toastSaved"));
            }}>{t("save")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!ne.enabled} onClick={() => dispatch({ type:
              "notify-email-test", by, item: { kind: "test-notice",
                employeeId: me, to: v.person?.email ?? "",
                params: { name: v.person?.name[pref.language] ?? "" },
                day: v.day, at: "10:00" } })}>{t("sendMine")}</button>
        </div>
      </Block>
      <Block title={t("myKinds")}>
        {EMAIL_KINDS.filter((k) => k !== "test-notice").map((k) => (
          <label key={k} className={s.check}>
            <input type="checkbox" checked={pref.optIn[k] === true}
              onChange={(e) => set({ t: "opt", kind: k,
                on: e.target.checked })} />
            <span>{KIND_NAME[k][lang]}</span>
          </label>
        ))}
      </Block>
      <Block title={t("language")}>
        <label className={s.field}>{t("language")}
          <select value={pref.language} onChange={(e) => set({ t: "lang",
            lang: e.target.value === "ar" ? "ar" : "en" })}>
            <option value="en">{tl("common.english")}</option>
            <option value="ar">العربية</option>
          </select></label>
      </Block>
      <Block title={t("quiet")}>
        <p className={s.muted}>{t("quietHelp")}</p>
        <label className={s.check}>
          <input type="checkbox" checked={q.enabled} onChange={(e) => {
            const nq = { ...q, enabled: e.target.checked };
            setQ(nq);
            if (quietOk(nq)) set({ t: "quiet", quiet: nq });
          }} /><span>{t("quietOn")}</span></label>
        <div className={s.row}>
          <label className={s.field}>{t("quietFrom")}
            <input type="time" value={q.start} dir="ltr"
              onChange={(e) => setQ({ ...q, start: e.target.value })} />
          </label>
          <label className={s.field}>{t("quietTo")}
            <input type="time" value={q.end} dir="ltr"
              onChange={(e) => setQ({ ...q, end: e.target.value })} />
          </label>
        </div>
        {qerr && <p className={s.error} role="alert">{t("quietBad")}</p>}
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              setQerr(!quietOk(q));
              if (quietOk(q)) {
                set({ t: "quiet", quiet: q });
                toast.show(t("toastSaved"));
              }
            }}>{t("save")}</button>
        </div>
      </Block>
    </div>
  );
}
