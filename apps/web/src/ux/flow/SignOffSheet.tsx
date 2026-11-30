import { ExplainLink } from "../../components/explain";
import type { Approval } from "../../demo/data/types";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import { buttonClass } from "../../ui/Button";
import { Money } from "../../ui/Money";
import { Sheet } from "../../ui/templates";
import { signExplain } from "./explain";
import { useWords } from "./words";
import s from "./flow.module.css";

/**
 * The confirmation before a sign-off from Home: what is being signed,
 * the figure with its explain link, who is signing, and the next step.
 * It is a modal sheet (focus held inside, Esc or Cancel closes it), and
 * nothing is decided, so no count moves, until Confirm. The caller does
 * the actual decision and its audit line, as before.
 */
export function SignOffSheet(p: { open: boolean; a: Approval;
  /** The kind in words and who it is about, for the first line. */
  what: string; count: number; onClose(): void; onConfirm(): void }) {
  const { lang } = useLocale();
  const say = useWords();
  const { data, state } = useDemo();
  const me = data.employee(personFor(data, state.role));
  const a = p.a;
  return (
    <Sheet open={p.open} title={say("sign.title")} onClose={p.onClose}>
      <div className={s["sign"]} data-testid="signoff-sheet">
        <dl className={s["signRow"]}>
          <dt>{say("sign.what")}</dt>
          <dd>{p.what}, {a.title[lang]}</dd>
        </dl>
        <dl className={s["signRow"]}>
          <dt>{say("sign.figure")}</dt>
          <dd>
            {a.amountFils === null ? say("sign.nofig") : (
              <>
                <Money value={a.amountFils} size="md" />{" "}
                <ExplainLink explanation={signExplain({ id: a.id,
                  title: a.title[lang], subject: p.what,
                  fils: a.amountFils, say })}>
                  {say("sign.explain")}
                </ExplainLink>
              </>
            )}
          </dd>
        </dl>
        <dl className={s["signRow"]}>
          <dt>{say("sign.who")}</dt>
          <dd>{me.name[lang]}, {me.role[lang]}</dd>
        </dl>
        <dl className={s["signRow"]}>
          <dt>{say("sign.next")}</dt>
          <dd>{say(`sign.next.${a.kind}`)}</dd>
        </dl>
        <p className={s["muted"]}>{say("sign.countKept",
          { n: p.count })}</p>
        <div className={s["signActs"]}>
          <button type="button" className={buttonClass("secondary")}
            onClick={p.onClose}>{say("sign.cancel")}</button>
          <button type="button" className={buttonClass("primary")}
            onClick={p.onConfirm}>{say("sign.confirm")}</button>
        </div>
      </div>
    </Sheet>
  );
}
