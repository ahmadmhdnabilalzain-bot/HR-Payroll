import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import s from "../recruiting/recruiting.module.css";
import { connectorLink } from "./connector";
import { useVideo } from "./useVideo";
import { say } from "./words";

/**
 * The connector's button on the booking form: it fills the link field
 * with the link for the interview being booked (its id is the next
 * recruiting number). HR only; hidden while the feature is off.
 */
export function VideoBookLink(p: { id: string;
  onMade(link: string): void }) {
  const v = useVideo();
  const { lang } = useLocale();
  if (!v.on || v.role !== "hr") return null;
  return (
    <div className={s.row}>
      <Button variant="secondary" onClick={() => {
        v.send({ kind: "connector", interviewId: p.id });
        p.onMade(connectorLink(p.id));
      }}>{say("create", lang)}</Button>
    </div>
  );
}
