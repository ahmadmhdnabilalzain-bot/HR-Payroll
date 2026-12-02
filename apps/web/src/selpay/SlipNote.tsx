import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import { Money } from "../ui/Money";
import { rowsOf } from "./model";
import s from "./selpay.module.css";

/**
 * On a person's payslip: "Paid now / Held for later", only for a
 * person with a split in force. Nothing for everyone else, so the
 * default story's payslips read as before.
 */
export function SplitSlipNote(p: { employeeId: string }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const r = rowsOf(data, state).find((x) => x.employeeId === p.employeeId &&
    x.fits && x.state !== "waiting");
  if (r === undefined) return null;
  return (
    <Card variant="flat" pad="sm" informational>
      <p className={s.note} data-testid="selpay-slip">
        <strong>{t("selpay.slipLine")}</strong>{" "}
        <span>{t("selpay.slipNow")}{" "}
          <Money value={r.now} size="sm" tween={false} /></span>{" / "}
        <span>{t(r.state === "released" ? "selpay.slipCarried"
          : "selpay.slipLater")}{" "}
        <Money value={r.held} size="sm" tween={false} /></span>
      </p>
    </Card>
  );
}
