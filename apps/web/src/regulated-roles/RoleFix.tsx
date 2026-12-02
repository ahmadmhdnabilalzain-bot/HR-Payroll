import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useMakerChecker } from "../demo/makerChecker";
import { VarList, VarRow } from "../pay/variable/rows";
import b from "../ui/button.module.css";
import { DownloadDoc } from "../ui/DownloadDoc";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import s from "../asks/asks.module.css";
import { roleDoc } from "./docs";
import { holderName, roleIds, roleRow, STATE_WORD, stateNote }
  from "./source";

/**
 * The item page's block for one listed role: the fact of the record,
 * the sign-off and the downloads. The General manager signs a record
 * off as complete as entered and can take it back. Nothing here says
 * anything about the person or the record's contents.
 */
export function RoleFix(p: { f: { id: string } }) {
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const toast = useToast();
  const mc = useMakerChecker();
  const r = roleRow(data.payCalendar().asOf, roleIds(state), p.f.id);
  if (r === null) return null;
  const signed = state.regRoleSignoffs[r.roleId];
  const mayDo = state.role === "gm" && !state.readOnly;
  const sign = (): void => {
    dispatch({ type: "regrole-signoff", roleId: r.roleId,
      signoff: { by: mc.makerId, role: state.role, on: mc.today } });
    toast.show(t("swMisc.rrSignedToast"), () => dispatch({
      type: "regrole-unsign", roleId: r.roleId }));
  };
  return (
    <Card as="section" container pad="md"
      ariaLabel={t("swMisc.rrRecord")}>
      <div className={s.stack ?? ""}>
        <VarList label={t("swMisc.rrRecord")}>
          <VarRow title={t("swMisc.rrHolder")} end={holderName(data, r)} />
          <VarRow title={t("swMisc.rrReference")}
            note={t("swMisc.rrAsEntered")}
            end={r.record?.reference ?? t("swMisc.rrNone")} />
          <VarRow title={t("swMisc.rrRecordedOn")}
            end={r.record === null ? t("swMisc.rrNone")
            : formatDate(r.record.recordedOn, lang)} />
          <VarRow title={t("swMisc.rrEndsOn")} note={stateNote(r)}
            end={r.record?.expiresOn == null ? t("swMisc.rrNoEnd")
              : formatDate(r.record.expiresOn, lang)} />
          <VarRow title={t("swMisc.rrStatus")} end={STATE_WORD[r.state]} />
          <VarRow title={t("swMisc.rrSignoff")}
            note={t("swMisc.rrSignoffNote")}
            end={signed === undefined ? t("swMisc.rrNotSigned")
            : formatDate(signed.on, lang)} />
        </VarList>
        <div className={s.actions}>
          {mayDo && signed === undefined && r.record !== null && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={sign}>{t("swMisc.rrSignOff")}</button>)}
          {mayDo && signed !== undefined && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => dispatch({ type: "regrole-unsign",
                roleId: r.roleId })}>
                {t("swMisc.rrTakeBack")}</button>)}
          {(state.role === "hr" || state.role === "gm") && (
            <DownloadDoc menu={false}
              doc={() => roleDoc(data, r, signed)} />)}
        </div>
      </div>
    </Card>
  );
}
