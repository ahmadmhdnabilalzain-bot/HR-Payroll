import { useLocale } from "../i18n/LocaleProvider";
import { portNote, type PortAdapterInfo } from "./port";
import s from "./desk.module.css";

/** The label under a screen whose figures come through a port. */
export function PortNote(p: { adapter: Pick<PortAdapterInfo, "demo"> }) {
  const { lang } = useLocale();
  const text = portNote(p.adapter, lang);
  return text === "" ? null
    : <p className={s.basis} role="note">{text}</p>;
}
