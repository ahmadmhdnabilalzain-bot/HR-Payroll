import { useAmountsHidden } from "../app/AppContext";
import { showAmount } from "../core/money";
import { useLocale } from "../i18n/LocaleContext";
import type { TextStep } from "../theme/tokens";
import { Text, type TextTone } from "./Text";

/**
 * An amount from fils (decimal string). Masked as "AED ••••" when
 * Hide amounts is on; the spoken label never reveals a masked figure.
 */
export function Money(p: { fils: string; variant?: TextStep;
  tone?: TextTone; bold?: boolean; hide?: boolean }) {
  const { locale, t } = useLocale();
  const global = useAmountsHidden();
  const hide = p.hide ?? global;
  const text = showAmount(p.fils, locale, hide);
  return (
    <Text variant={p.variant ?? "body"} tone={p.tone ?? "text"}
      bold={p.bold === true}
      accessibilityLabel={hide ? t("common.amountHidden") : text}>
      {text}
    </Text>
  );
}
