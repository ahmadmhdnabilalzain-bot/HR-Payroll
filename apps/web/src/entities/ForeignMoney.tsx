import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { amountsHidden } from "../ui/mask";
import { Money } from "../ui/Money";
import { formatMinor } from "./format";
import type { Ccy } from "./types";
import s from "./entities.module.css";

const MASK = "•".repeat(6);

/**
 * An amount in any of the group's currencies. AED goes through the
 * shared <Money/> (rolling digits, the one formatter); other currencies
 * are set the same way in this one place, tabular, left to right inside
 * Arabic, and masked while amounts are hidden or the viewer is the IT
 * manager. Never write an amount of this module as plain text.
 */
export function ForeignMoney(p: { minor: bigint; ccy: Ccy;
  size?: "hero" | "lg" | "md" | "sm"; signed?: boolean }) {
  const { lang, t } = useLocale();
  const { state } = useDemo();
  if (p.ccy === "AED") {
    return <Money value={p.minor as never} size={p.size ?? "md"}
      {...(p.signed === true ? { signed: true } : {})} />;
  }
  if (amountsHidden(state)) {
    return (
      <span className={`${s.money} ${s.masked}`} dir="ltr">
        <span className="visually-hidden">{t("shell.amountsHidden")}</span>
        <span aria-hidden="true">{p.ccy} {MASK}</span>
      </span>
    );
  }
  return (
    <span className={s.money} dir="ltr" data-ccy={p.ccy}>
      {formatMinor(p.minor, p.ccy, lang,
        p.signed === true ? { plus: true } : {})}
    </span>
  );
}
