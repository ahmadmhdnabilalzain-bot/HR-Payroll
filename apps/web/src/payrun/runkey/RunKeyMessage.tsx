import { hrefOf } from "../../demo/route";
import { formatMonth } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { Outcome } from "./key";

/** The plain message for what a create request did, with the run link. */
export function RunKeyMessage(p: { outcome: Outcome | null }) {
  const { t, lang } = useLocale();
  const o = p.outcome;
  if (o === null) return null;
  const month = formatMonth(o.period, lang);
  const text = o.kind === "created" ? t("runkey.created",
    { month, id: o.runId }) : o.kind === "repeat" ? t("runkey.repeat")
    : o.kind === "exists" ? t("runkey.exists", { month })
      : t("runkey.conflict");
  return (
    <p role="status" data-testid="runkey-message" data-kind={o.kind}>
      {text}{" "}
      {o.kind !== "conflict" &&
        <a href={hrefOf("pay-run")}>{t("runkey.open")}</a>}
    </p>
  );
}
