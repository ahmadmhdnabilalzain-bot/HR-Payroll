import { stripPhoto } from "../photo-privacy/strip";
import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import {
  blobKey,
  dropFile,
  hasFile,
  keepFile,
  openFile,
} from "../people/files/blobs";
import { Field, SheetForm } from "../people/files/common";
import { docGroups, nextVersion, sizeText } from "../people/files/docs";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { PROOF_DOC, proofStateOf } from "./rules";
import type { AbsenceRecord } from "./state";
import s from "./absence.module.css";

/** The largest file the demo takes, as the Document library does. */
export const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["application/pdf", "image/png", "image/jpeg",
  "image/webp", "image/heic"];

/** Why a file cannot be taken, or null: type (PDF or image) and size. */
export function fileProblem(f: { type: string; size: number; name: string }):
  "type" | "size" | "empty" | null {
  if (f.size === 0) return "empty";
  const ext = /\.(pdf|png|jpe?g|webp|heic)$/i.test(f.name);
  if (!ALLOWED.includes(f.type) && !(f.type === "" && ext)) return "type";
  return f.size > MAX_BYTES ? "size" : null;
}

const BAD = { type: "absence.proofBadType", size: "absence.proofBadSize",
  empty: "absence.proofBadEmpty" } as const;

/** Who may read the file: HR and the person. Never a manager or IT. */
export const mayOpenProof = (me: string, role: string, employeeId: string):
  boolean => role === "hr" || me === employeeId;

/** Add proof to a leave record, as the person or as HR on their behalf
 * (with the day it was received). The bytes stay in this tab. */
export function AddProof(p: { record: AbsenceRecord; open: boolean;
  onClose(): void }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const today = data.people.asOf;
  const [file, setFile] = useState<File | null>(null);
  const [on, setOn] = useState(today);
  const r = p.record;
  const docType = PROOF_DOC[r.kind];
  const behalf = me !== r.employeeId;
  return (
    <SheetForm open={p.open} title={t("absence.addProof")}
      submitLabel={t("absence.save")} onClose={p.onClose}
      note={t("absence.proofNote")}
      onSubmit={() => {
        if (file === null) return t("absence.proofNoFile");
        const bad = fileProblem(file);
        if (bad !== null) return t(BAD[bad]);
        if (on > today) return t("absence.proofFuture");
        const version = nextVersion(docGroups(data, state),
          r.employeeId, docType);
        keepFile(blobKey(r.employeeId, docType, version), file);
        dispatch({ type: "files", op: { op: "upload", file: { by: me,
          role: state.role, on: today, employeeId: r.employeeId, docType,
          version, fileName: file.name, bytes: file.size,
          note: `Leave record ${r.id}` } } });
        dispatch({ type: "absence-proof", id: r.id, proof: { docType,
          version, fileName: file.name, bytes: file.size,
          receivedOn: on, receivedBy: me,
          onBehalfOf: behalf ? r.employeeId : null } });
        toast.show(t("absence.proofSaved"), () => {
          dropFile(blobKey(r.employeeId, docType, version));
        });
        setFile(null);
        return null;
      }}>
      <Field label={t("absence.proofFile")}
        help={t("absence.proofHelp", { mb: MAX_BYTES / 1048576 })}>
        <input type="file" accept="application/pdf,image/*"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f === undefined) setFile(null);
            else void stripPhoto(f).then(setFile);
          }} />
      </Field>
      {behalf && (
        <Field label={t("absence.receivedOn")}>
          <input type="date" value={on} max={today}
            onChange={(e) => setOn(e.target.value)} />
        </Field>)}
    </SheetForm>
  );
}

/** The proof of one record, in the words the viewer may read: HR and
 * the person see the file; a manager or the General manager see only
 * that proof was received. */
export function ProofLine(p: { record: AbsenceRecord }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const [sheet, setSheet] = useState(false);
  const r = p.record;
  const me = personFor(data, state.role);
  const st = proofStateOf(r);
  const names = (id: string): string => data.people.person(id)?.name.en
    ?? id;
  if (st === "none-needed") return <span>{t("absence.proofNone")}</span>;
  const see = mayOpenProof(me, state.role, r.employeeId);
  const may = (state.role === "hr" || me === r.employeeId) &&
    !state.readOnly;
  if (st === "received" && r.proof !== null) {
    const x = r.proof;
    const key = blobKey(r.employeeId, x.docType, x.version);
    return (
      <span className={s.proofLine}>
        <strong>{t("absence.proofReceived")}</strong>
        {see && (
          <>
            <span>{x.docType}, {x.fileName} {sizeText(x.bytes)}</span>
            <span>{t("absence.proofBy", { date: x.receivedOn,
              name: names(x.receivedBy) })}
            {x.onBehalfOf !== null ? ` ${t("absence.onBehalf")}` : ""}
            </span>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={!hasFile(key)}
              onClick={() => { openFile(key); }}>
              {hasFile(key) ? t("absence.openFile")
                : t("absence.fileGone")}</button>
          </>)}
      </span>
    );
  }
  return (
    <span className={s.proofLine}>
      <strong>{t("absence.proofAwaitedWord")}</strong>
      {may && (
        <>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setSheet(true)}>
            {t("absence.addProof")}</button>
          <AddProof record={r} open={sheet}
            onClose={() => setSheet(false)} />
        </>)}
    </span>
  );
}
