import type { T } from "../i18n/t";
import type { Lang } from "../i18n/types";
import { FIELDS } from "./fields";
import type { Reason } from "./state";

/** A failure reason in words, naming each field in the reader's language. */
export function reasonText(r: Reason, t: T, lang: Lang): string {
  const keys = r.keys.map((k) => FIELDS.find((f) => f.key === k)
    ?.label[lang] ?? k).join(", ");
  switch (r.code) {
    case "missing": return t("mailmerge.rMissing", { keys });
    case "unknown": return t("mailmerge.rUnknown", { keys });
    case "no-chain": return t("mailmerge.rNoChain");
    case "gone": return t("mailmerge.rGone");
  }
}
