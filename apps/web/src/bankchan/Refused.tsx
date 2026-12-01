import { PageHead } from "../ui/templates";
import s from "../payables/payables.module.css";
import { useWords } from "./words";

/**
 * The bank channel's refusal: the page a deep link under `#/bankchan`
 * shows to a seat the channel is not for (HR and the General manager
 * only). The route guard refuses the URL (nav/registry.ts), and this
 * page says so in the module's own words. It shows no pay and no batch.
 */
export function BankChannelRefused() {
  const say = useWords();
  return (
    <div className={s.wrap}>
      <PageHead title={say("na.title")} />
      <p className={s.muted}>{say("na.body")}</p>
    </div>
  );
}
