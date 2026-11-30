import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { PageHead } from "../../ui/templates";
import s from "./moves.module.css";

const TITLE: Record<"joiner" | "leaver" | "offer" | "page", MessageKey> = {
  joiner: "swHiring.msJoiner", leaver: "swHiring.msLeaver",
  offer: "swHiring.msOffer", page: "swHiring.msPage" };

/** A record that does not exist: say so, and the way back. */
export function Missing(p: { what: "joiner" | "leaver" | "offer" | "page" }) {
  const { t } = useLocale();
  return (
    <div className={s.frame}>
      <PageHead title={t(TITLE[p.what])}
        lede={t("swHiring.msLede")}
        back={{ label: t("swHiring.gBackPeople"), href: hrefOf("people") }} />
    </div>
  );
}
