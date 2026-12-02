import { hrefOf } from "../demo/route";
import { dayCountVars } from "../people/words";
import { useDemo } from "../demo/state";
import { annualNow, canSee, personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { countryName } from "../people/words";
import b from "../ui/button.module.css";
import { Avatar, Card } from "../ui/kit";
import { KeyValues, RecordTabs } from "../ui/templates";
import { Equipment } from "../it/Equipment";
import { signTab } from "../people/esign/Sign";
import m from "./mine.module.css";

/** E06: the viewer's own record (RT): details, and pay with the slip. */
export function MyProfile() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const me = personFor(data, state.role);
  const x = data.people.person(me);
  if (x === null) return null;
  const balance = annualNow(data, state, me);
  const approver = data.people.person(x.approverId);
  return (
    <RecordTabs title={x.name[lang]}
      lede={`${x.role[lang]} · ${x.department[lang]}`}
      stats={[
        { label: t("me.joined"), value: formatDate(x.joinedOn, lang) },
        ...(balance === null ? [] : [{ label: t("me.leaveLeft"),
          value: t("timeoff.annualLeft",
              dayCountVars(balance.availableDays, lang)) }]),
        { label: t("me.documents"),
          value: String(data.home.documents(me).length) }]}
      tabs={[
        { id: "details", label: t("me.tabDetails"), render: () => (
          <Card container pad="md">
            <KeyValues items={[
              { label: t("me.number"), value: x.number },
              { label: t("me.job"), value: x.role[lang] },
              { label: t("me.department"), value: x.department[lang] },
              { label: t("me.branch"), value: x.branch[lang] },
              { label: t("me.email"), value: x.email },
              { label: t("me.emiratesId"), value: x.emiratesIdMasked },
              { label: t("me.nationality"),
                value: countryName(x.nationality, lang) },
              { label: t("me.approver"),
                // A link only where the viewer may open that profile.
                value: approver === null ? "" : (
                  <span className={m.person}>
                    <Avatar id={approver.id} name={approver.name[lang]}
                      size={24} />
                    {canSee(data, state, approver.id) ? (
                      <a href={hrefOf("people", approver.id)}>
                        {approver.name[lang]}</a>) : approver.name[lang]}
                  </span>) }]} />
          </Card>) },
        { id: "pay", label: t("me.tabPay"), render: () => (
          <Card container pad="md">
            <div className={m.stack}>
              <KeyValues items={[{ label: t("me.iban"),
                value: x.ibanMasked ?? t("me.noIban") }]} />
              <a className={`${b.btn} ${b.secondary}`}
                href={hrefOf("people", me, "payslip")}>
                {t("me.openPayslip")}
              </a>
            </div>
          </Card>) },
        { id: "equipment", label: t("swProMeDocs.meEquipment"), render: () => (
          <Equipment employeeId={me} />) },
        signTab(`bank:${me}`, `privacy:${me}`)]} />
  );
}
