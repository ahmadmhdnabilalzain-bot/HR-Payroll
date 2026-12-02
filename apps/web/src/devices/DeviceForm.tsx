import {
  ADAPTERS,
  DEVICE_KINDS,
  type DeviceKind,
} from "@payroll/time-client/devices";
import { useState, type FormEvent } from "react";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, StatTile } from "../ui/kit";
import { Clock, ListChecks, Laptop } from "../ui/kit/icons";
import { useToast } from "../ui/Toast";
import { PageFoot, PageHead } from "../ui/templates";
import { counts, mayAct } from "./model";
import { kindWord } from "./words";
import s from "./devices.module.css";

const CODE = /^[A-Z0-9][A-Z0-9-]{1,31}$/;

/** `#/devices/new` and `#/devices/device/<code>`: register, edit,
 * disable or enable one reader. The code never changes once kept. */
export function DeviceForm(p: { code: string | null }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const found = p.code === null ? undefined
    : state.punchDevices.find((d) => d.code === p.code);
  const [code, setCode] = useState(found?.code ?? "");
  const [site, setSite] = useState(found?.site ?? "");
  const [kind, setKind] = useState<DeviceKind>(found?.kind ?? "face");
  const [fmt, setFmt] = useState(found?.adapterId ?? "northgate");
  const [error, setError] = useState<string | null>(null);
  const act = mayAct(state.role);
  const back = { label: t("devices.title"), href: hrefOf("devices") };
  if (p.code !== null && found === undefined) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={t("devices.title")} back={back} />
        <p className={s.muted} role="status">{t("devices.notFound")}</p>
        <PageFoot />
      </section>
    );
  }
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (found === undefined && !CODE.test(c)) {
      return setError(t("devices.codeBad"));
    }
    if (found === undefined && state.punchDevices.some((d) => d.code ===
      c)) return setError(t("devices.codeTaken"));
    if (site.trim() === "") return setError(t("devices.siteEmpty"));
    if (found === undefined) {
      dispatch({ type: "dev-add", device: { code: c, site: site.trim(),
        kind, adapterId: fmt, status: "active",
        addedOn: data.people.asOf } });
      toast.show(t("devices.added", { code: c }));
    } else {
      dispatch({ type: "dev-edit", code: found.code, site: site.trim(),
        kind, adapterId: fmt });
      toast.show(t("devices.saved", { code: found.code }));
    }
    navigate("devices");
  };
  const flip = (): void => {
    if (found === undefined) return;
    const off = found.status === "active";
    dispatch({ type: "dev-status", code: found.code,
      status: off ? "disabled" : "active" });
    toast.show(t(off ? "devices.nowDisabled" : "devices.nowEnabled",
      { code: found.code }));
  };
  const mine = found === undefined ? null : counts(state.devicePunches
    .filter((x) => x.deviceCode === found.code));
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="dv-h">
      <PageHead id="dv-h" back={back}
        title={found === undefined ? t("devices.newTitle")
          : t("devices.editTitle", { code: found.code })}
        lede={found === undefined ? t("devices.newLede")
          : t("devices.editLede")}
        actions={found !== undefined && act ? (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={flip}>{t(found.status === "active"
              ? "devices.disable" : "devices.enable")}</button>) : undefined}
        meta={found === undefined ? undefined : <p className={s.muted}>
          {t(found.status === "active" ? "devices.active"
            : "devices.disabled")}</p>} />
      {mine !== null && (
        <div className={s.tiles} data-testid="dev-stats">
          <StatTile flat icon={Laptop} label={t("devices.statPunches")}
            value={mine.imported} />
          <StatTile flat icon={ListChecks}
            label={t("devices.statMatched")} value={mine.matched} />
          <StatTile flat icon={Clock} label={t("devices.statWaiting")}
            value={mine.awaiting} />
        </div>)}
      <Card container pad="md">
      <form className={s.form} onSubmit={submit} noValidate>
        <label className={s.field}>
          <span className={s.label}>{t("devices.code")}</span>
          <input className={s.input} value={code} disabled={found !==
            undefined || !act} autoComplete="off" spellCheck={false}
            onChange={(e) => setCode(e.target.value)} />
          <span className={s.muted}>{t("devices.codeHint")}</span>
        </label>
        <label className={s.field}>
          <span className={s.label}>{t("devices.site")}</span>
          <input className={s.input} value={site} disabled={!act}
            onChange={(e) => setSite(e.target.value)} />
        </label>
        <label className={s.field}>
          <span className={s.label}>{t("devices.kind")}</span>
          <select className={s.input} value={kind} disabled={!act}
            onChange={(e) => setKind(e.target.value as DeviceKind)}>
            {DEVICE_KINDS.map((k) => (
              <option key={k} value={k}>{kindWord(k, t)}</option>))}
          </select>
        </label>
        <label className={s.field}>
          <span className={s.label}>{t("devices.format")}</span>
          <select className={s.input} value={fmt} disabled={!act}
            onChange={(e) => setFmt(e.target.value)}>
            {ADAPTERS.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>))}
          </select>
        </label>
        {error !== null && <p className={s.error} role="alert">{error}</p>}
        {act && (
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {found === undefined ? t("devices.save")
                : t("devices.saveEdit")}</button>
            <a className={`${b.btn} ${b.quiet}`} href={back.href}>
              {t("devices.cancel")}</a>
          </div>)}
      </form>
      </Card>
      <PageFoot />
    </section>
  );
}
