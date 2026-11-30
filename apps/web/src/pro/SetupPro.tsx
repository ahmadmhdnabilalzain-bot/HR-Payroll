import { useState } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { useUi } from "../time/uiWords";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { Outside } from "../shell/Outside";
import tpl from "../ui/templates/templates.module.css";
import { Facts } from "./Bits";
import { assignedPro } from "./model";
import s from "./pro.module.css";

/**
 * Setup, PRO (`#/setup/pro`): the external firm that handles the
 * company's government paperwork. HR chooses it, and may correct the
 * contact name and email; the General manager reads. With no PRO,
 * "Share with PRO" is switched off and says why. No fees live here.
 */
export function SetupPro() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const ui = useUi();
  const now = assignedPro(data, state);
  const [pick, setPick] = useState(now?.id ?? "none");
  const [contact, setContact] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  if (state.role !== "hr" && state.role !== "gm") return <Outside />;
  const edit = state.role === "hr";
  const chosen = data.pro.directory.find((x) => x.id === pick);
  const name = contact ?? (chosen?.id === now?.id ? now?.contactName
    : chosen?.contactName) ?? "";
  const mail = email ?? (chosen?.id === now?.id ? now?.email
    : chosen?.email) ?? "";
  const set = (next: typeof state.proAssigned): void => {
    const was = state.proAssigned;
    dispatch({ type: "pro-set", pro: next });
    toast.show(t("swProMeDocs.proSetupSaved"),
      () => dispatch({ type: "pro-set", pro: was }));
  };
  const save = (): void => {
    if (chosen === undefined) return set("none");
    set({ ...chosen, contactName: name.trim() === "" ? chosen.contactName
      : name.trim(), email: mail.trim() === "" ? chosen.email
      : mail.trim() });
    setContact(null);
    setEmail(null);
  };
  return (
    <div className={tpl.page}>
      <PageHead title={t("swProMeDocs.proSetupTitle")}
        lede={t("swProMeDocs.proSetupLede")}
        state={now === null ? { word: ui("st.notSet"), tone: "warning" }
          : { word: ui("st.set"), tone: "success" }} />
      <div className={s.stack}>
        <Facts items={now === null
          ? [[t("swProMeDocs.proSetupAssigned"), t("swProMeDocs.proFactNone")]]
          : [[t("swProMeDocs.proSetupAssigned"), now.name],
            [t("swProMeDocs.proFactContact"), now.contactName],
            [t("swProMeDocs.proSetupEmail"), now.email],
            [t("swProMeDocs.proSetupPhone"), now.phone],
            [t("swProMeDocs.proSetupHandles"),
              now.handles.map((k) => data.expiry.kindWord[k]).join(", ")]]} />
        <div className={s.field}>
          <label htmlFor="pro-pick">{t("swProMeDocs.proSetupFirm")}</label>
          <select id="pro-pick" value={pick} disabled={!edit}
            onChange={(e) => { setPick(e.target.value); setContact(null);
              setEmail(null); }}>
            {data.pro.directory.map((x) => (
              <option key={x.id} value={x.id}>{x.name}</option>
            ))}
            <option value="none">{t("swProMeDocs.proSetupNoPro")}</option>
          </select>
        </div>
        {chosen !== undefined && (
          <>
            <div className={s.field}>
              <label htmlFor="pro-contact">
                {t("swProMeDocs.proSetupContactName")}</label>
              <input id="pro-contact" value={name} disabled={!edit}
                onChange={(e) => setContact(e.target.value)} />
            </div>
            <div className={s.field}>
              <label htmlFor="pro-email">
                {t("swProMeDocs.proSetupEmail")}</label>
              <input id="pro-email" value={mail} disabled={!edit}
                onChange={(e) => setEmail(e.target.value)} />
            </div>
          </>
        )}
        {edit ? (
          <span className={s.row}>
            <Button variant="primary" onClick={save}>
              {ui("pro.save")}</Button>
            <Button variant="quiet"
              onClick={() => { set(null); setPick(data.pro.defaultId);
                setContact(null); setEmail(null); }}>
              {t("swProMeDocs.proSetupReset")}</Button>
          </span>
        ) : (
          <p className={s.meta}>{t("swProMeDocs.proSetupReadOnly")}</p>
        )}
        <p className={s.note}>{data.pro.note}</p>
      </div>
      <PageFoot />
    </div>
  );
}
