import { useMemo, useState } from "react";
import { canAttach } from "../../docread/access";
import { hrefOf, navigate } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import b from "../../ui/button.module.css";
import { Card, IconChip, SectionHeader } from "../../ui/kit";
import { ListChecks } from "../../ui/kit/icons";
import { PageHead } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { useLocale } from "../../i18n/LocaleProvider";
import { makeDraft, textHash } from "./draft";
import { receiptDuplicate, strong } from "./duplicate";
import { check, formFrom, type Form } from "./form";
import { parseReceipt, readCount } from "./parse";
import { ScanFields } from "./ScanFields";
import { ScanInput } from "./ScanInput";
import type { FieldName, Parsed } from "./types";
import { useScanSay, type ScanKey } from "./words-scan";
import a from "../assist.module.css";
import tpl from "../../ui/templates/templates.module.css";
import s from "./scan.module.css";

interface Read { text: string; parsed: Parsed; from: Form }

/**
 * The receipt scanner page: text in, a draft claim out, every field
 * marked found, guessed or missing and editable. Saving puts the draft
 * in the document reader's expense flow (My expenses opens the claim
 * filled in), so the claim follows the usual sign-off chain. Reading a
 * text writes one audit line (how many fields, never the text).
 */
export function Scan() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useScanSay();
  const toast = useToast();
  const me = personFor(data, state.role);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [read, setRead] = useState<Read | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [reason, setReason] = useState("");
  const seat = { role: state.role, grants: state.seatGrants,
    readOnly: state.readOnly };
  const checked = useMemo(() => form === null ? null : check(form), [form]);
  const dup = useMemo(() => form === null || checked === null ? null
    : receiptDuplicate(form, checked.total, textHash(read?.text ?? ""),
      state, me), [form, checked, read, state, me]);
  if (!canAttach(seat, "expense")) return (
    <div className={`${tpl.page} ${a.page}`}>
      <PageHead title={say("sc.title")} />
      <p>{say("sc.noRole")}</p></div>);
  const doRead = (t: string): void => {
    if (t.trim() === "") return setNote(say("sc.empty"));
    const parsed = parseReceipt(t);
    const from = formFrom(parsed);
    setRead({ text: t, parsed, from });
    setForm(from);
    setReason("");
    dispatch({ type: "assist-log", entry: { kind: "scan", by: me,
      ref: `${readCount(parsed)}/6`, on: data.people.asOf } });
  };
  const need = checked === null ? [] : checked.errors.map((e) =>
    say(`e.${e}` as ScanKey));
  const mustReason = strong(dup) && reason.trim() === "";
  const save = (): void => {
    if (read === null || form === null || checked === null ||
      checked.errors.length > 0 || mustReason) return;
    const id = `rc-${state.readings.length + 1}-${textHash(read.text)
      .slice(0, 6)}`;
    const made = makeDraft({ id, text: read.text, form, read: read.parsed,
      by: me, role: state.role, on: data.people.asOf });
    dispatch({ type: "docread-add", readings: [made.reading] });
    if (strong(dup)) dispatch({ type: "docread-reason", id, by: me,
      reason: reason.trim() });
    dispatch({ type: "docread-prepare", draft: made.draft });
    toast.show(say("sc.saved"), () => {
      dispatch({ type: "docread-unprepare", draftId: made.draft.id });
      dispatch({ type: "docread-remove", id, by: me });
    });
    navigate("me", "expenses");
  };
  return (
    <div className={`${tpl.page} ${a.page}`}>
      <PageHead title={say("sc.title")} lede={say("sc.lede")} />
      <Card container pad="md">
        <p className={a.how}><strong>{say("sc.limit")}</strong>{" "}
          {say("sc.how")}{" "}
          <a href={hrefOf("assist", "rules")}>{say("sc.rulesLink")}</a></p>
      </Card>
      <ScanInput text={text} onText={setText} onRead={doRead} note={note}
        onNote={setNote} onClear={() => {
          setText("");
          setNote("");
          setRead(null);
          setForm(null);
        }} />
      {read !== null && form !== null && checked !== null && (
        <Card as="section" labelledBy="scan-review" container pad="md">
          <div className={s.body}>
            <SectionHeader id="scan-review" title={(
              <span className={a.titleRow}>
                <IconChip icon={ListChecks} size={28} />
                {say("sc.review")}
              </span>)} />
            <p className={a.muted}>{say("sc.readOf",
              { found: readCount(read.parsed) })}</p>
            <ScanFields read={read.parsed} from={read.from} form={form}
              kinds={data.more.expenseKinds} onChange={(k: FieldName, v) =>
                setForm({ ...form, [k]: v })} />
            {dup !== null && (
              <div role="alert">
                <Card variant="tinted" tone="attention" pad="md" container>
                  <div className={`${s.body} ${s.dup}`}>
                    <strong>{say("dup.title")}</strong>
                    <span>{say(`dup.${dup.level}` as ScanKey)}</span>
                    <a href={dup.href}>{say("dup.open")}</a>
                    {strong(dup) && (
                      <label>{say("dup.reason")}
                        <input className={s.control} value={reason}
                          dir="auto" onChange={(e) =>
                            setReason(e.target.value)} /></label>)}
                  </div>
                </Card>
              </div>)}
            {need.length > 0 && <p className={s.note} role="status">
              {say("sc.needs", { what: need.join(lang === "ar" ? "، "
                : ", ") })}</p>}
            <p className={a.muted}>{say("sc.saveHelp")}</p>
            <div className={a.actions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={checked.errors.length > 0 || mustReason}
                onClick={save}>{say("sc.save")}</button>
            </div>
          </div>
        </Card>)}
    </div>
  );
}
