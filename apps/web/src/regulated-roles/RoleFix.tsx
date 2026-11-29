import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useMakerChecker } from "../pay/parts";
import { VarList, VarRow } from "../pay/variable/rows";
import b from "../ui/button.module.css";
import { DownloadDoc } from "../ui/DownloadDoc";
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
  const { lang } = useLocale();
  const toast = useToast();
  const mc = useMakerChecker();
  const r = roleRow(data.payCalendar().asOf, roleIds(state), p.f.id);
  if (r === null) return null;
  const signed = state.regRoleSignoffs[r.roleId];
  const mayDo = state.role === "gm" && !state.readOnly;
  const sign = (): void => {
    dispatch({ type: "regrole-signoff", roleId: r.roleId,
      signoff: { by: mc.makerId, role: state.role, on: mc.today } });
    toast.show("Signed off as complete as entered", () => dispatch({
      type: "regrole-unsign", roleId: r.roleId }));
  };
  return (
    <div className={s.stack ?? ""}>
      <VarList label="Role record">
        <VarRow title="Holder" end={holderName(data, r)} />
        <VarRow title="Reference" note="As the company entered it"
          end={r.record?.reference ?? "None"} />
        <VarRow title="Recorded on" end={r.record === null ? "None"
          : formatDate(r.record.recordedOn, lang)} />
        <VarRow title="Ends on" note={stateNote(r)}
          end={r.record?.expiresOn == null ? "No end date"
            : formatDate(r.record.expiresOn, lang)} />
        <VarRow title="Status" end={STATE_WORD[r.state]} />
        <VarRow title="Sign-off"
          note={"Complete as entered; not a check of the record"}
          end={signed === undefined ? "Not signed off"
          : formatDate(signed.on, lang)} />
      </VarList>
      <div className={s.actions}>
        {mayDo && signed === undefined && r.record !== null && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={sign}>Sign off</button>)}
        {mayDo && signed !== undefined && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => dispatch({ type: "regrole-unsign",
              roleId: r.roleId })}>Take back the sign-off</button>)}
        {(state.role === "hr" || state.role === "gm") && (
          <DownloadDoc menu={false}
            doc={() => roleDoc(data, r, signed)} />)}
      </div>
    </div>
  );
}
