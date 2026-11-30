import { channelOf, type MessageKind, type Prepared } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { RUN } from "../ledger/sources";
import { meOf, stampNow } from "../payrun/flow/view";
import { mayOptIn, mayWork } from "./access";
import { consentOf, settingOf, type MsgStep } from "./model";
import { useSay } from "./words";

/** Everything a messaging screen reads, in one place. */
export function useMsg() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useSay();
  const me = meOf(data, state);
  const setting = settingOf(state.msgLog);
  const who = (id: string): string => data.employee(id).name[lang];
  return {
    data, state, lang, say, me, setting, who,
    log: state.msgLog,
    work: mayWork(state),
    own: mayOptIn(state),
    mine: consentOf(state.msgLog, me),
    /** Adds one step; who and when (the demo clock) are filled in. */
    add: (step: MsgStep): void => dispatch({ type: "msg-log",
      event: { ...step, by: me, on: stampNow(data) } as never }),
    /** The message as it would arrive, or null when it is refused. */
    preview: (kind: MessageKind, id: string, phone: string): Prepared |
      null => {
      const r = channelOf(setting).prepare({ kind, to: phone,
        seq: state.nextMsg, params: paramsOf(kind, who(id)) });
      return r.ok ? r.prepared : null;
    },
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
    time: (iso: string): string => iso.slice(11, 16),
  };
}

export type Msg = ReturnType<typeof useMsg>;

/** Sample parts for a kind: a name, the pay month, fixed leave dates. */
export function paramsOf(kind: MessageKind, name: string)
  : Record<string, string> {
  switch (kind) {
    case "payslip-ready":
    case "pay-paid": return { name, month: RUN };
    case "test-notice": return { name };
    default: return { name, from: `${RUN}-03`, to: `${RUN}-07` };
  }
}
