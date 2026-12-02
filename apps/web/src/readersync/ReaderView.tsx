import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import { isOn, mayOpen } from "./model";
import { Readers } from "./Readers";
import { RunRecord } from "./RunRecord";
import { Runs } from "./Runs";
import { useReader } from "./useReader";
import s from "./readersync.module.css";

/** The wall while the setup switch "Biometric reader sync" is off. */
function Wall() {
  const { t } = useLocale();
  const r = useReader();
  return (
    <section className={`${s.page} ${s.frame}`} data-testid="rs-off">
      <PageHead title={t("readersync.offTitle")}
        lede={t("readersync.offBody")} />
      {/* A card that holds the switch; read-only it only informs. */}
      <Card container={r.act} informational={!r.act}>
        {r.act ? (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => r.switchTo(true)}>
            {t("readersync.switchOn")}</button>)
          : <p className={s.muted}>{t("readersync.readOnly")}</p>}
      </Card>
      <PageFoot />
    </section>
  );
}

/**
 * `#/readers`: live reader sync (Demo connector).
 *
 *   #/readers              the readers, the run button, IT's health tile
 *   #/readers/runs         the sync log, a Retry on a failed run
 *   #/readers/runs/<id>    one run: its figures and errors
 *
 * HR and the IT manager act; the General manager reads; the manager and
 * the employee reach none of it. Off by default: the wall until HR or
 * IT switches it on.
 */
export function ReaderView(p: ViewProps) {
  const { state } = useDemo();
  const [page, id] = p.rest;
  if (!mayOpen(state.role)) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <Outside />
        <PageFoot />
      </section>
    );
  }
  if (!isOn(state)) return <Wall />;
  if (page === "runs" && id !== undefined) {
    return <RunRecord key={id} id={id} />;
  }
  if (page === "runs") return <Runs />;
  return <Readers />;
}
