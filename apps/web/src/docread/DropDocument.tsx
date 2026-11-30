import { stripPhoto } from "../photo-privacy/strip";
import { useEffect, useId, useRef, useState } from "react";
import b from "../ui/button.module.css";
import s from "./docread.module.css";
import type { Incoming } from "./ingest";
import { DEMO_STATEMENT, type Target } from "./types";
import { useDocread } from "./useDocread";

async function fromFiles(files: Iterable<File>): Promise<Incoming[]> {
  const out: Incoming[] = [];
  for (const f of files) {
    const kept = await stripPhoto(f); // location data never enters
    out.push({ name: f.name, mime: f.type,
      bytes: new Uint8Array(await kept.arrayBuffer()) });
  }
  return out;
}

/**
 * "Drop a document": drag it here, choose it, paste it, or take a photo
 * (the camera is a seam: a picture is not read by the demo reader, and
 * the screen says so). Several files, or a zip, open as one list. The
 * reading is only ever a DRAFT: nothing is sent anywhere until a person
 * signs it off.
 */
export function DropDocument(p: { target: Target; subject?: string | null;
  label?: string | undefined; compact?: boolean }) {
  const { may, attach, samples } = useDocread();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [note, setNote] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const cam = useRef<HTMLInputElement>(null);

  const run = async (items: Incoming[]): Promise<void> => {
    if (items.length === 0) return;
    setBusy(true);
    setNote("");
    try {
      const r = await attach(items, p.target, p.subject ?? null);
      if (r.skipped.length > 0) setNote(`Skipped: ${r.skipped.join("; ")}`);
      location.hash = r.href;
    } catch {
      setNote("I could not read this file: enter the details.");
    } finally {
      setBusy(false);
    }
  };
  const runFiles = async (fs: Iterable<File>): Promise<void> =>
    run(await fromFiles(fs));

  useEffect(() => {
    const onPaste = (e: ClipboardEvent): void => {
      const t = e.target as HTMLElement | null;
      if (t !== null && /^(input|textarea|select)$/i.test(t.tagName)) return;
      const fs = e.clipboardData?.files;
      if (fs !== undefined && fs.length > 0) void runFiles(Array.from(fs));
    };
    addEventListener("paste", onPaste);
    return () => removeEventListener("paste", onPaste);
  });

  if (!may(p.target)) return null;
  const mine = samples.filter((x) => x.target === p.target);
  const rest = samples.filter((x) => x.target !== p.target);
  return (
    <section className={s.drop} data-over={over ? "yes" : "no"}
      data-compact={p.compact === true ? "yes" : "no"}
      aria-labelledby={`${id}-t`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void runFiles(Array.from(e.dataTransfer.files));
      }}>
      <h2 id={`${id}-t`} className={s.dropTitle}>
        {p.label ?? "Drop a document"}</h2>
      <p className={s.muted}>Drag a PDF or a zip of PDFs here, paste one, or
        choose a file. I read it and fill in a draft. Nothing is sent until
        a person signs it off.</p>
      <div className={s.dropRow}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={busy} onClick={() => input.current?.click()}>
          Choose a file</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={busy} onClick={() => cam.current?.click()}>
          Take a photo</button>
        <label className={s.sample}>
          <span>Try a sample</span>
          <select value="" disabled={busy} onChange={(e) => {
            const f = samples.find((x) => x.id === e.target.value);
            if (f !== undefined) {
              void run([{ name: f.fileName, mime: "application/pdf",
                bytes: f.bytes() }]);
            }
          }}>
            <option value="">Choose a sample</option>
            {mine.length > 0 && <optgroup label="For this page">
              {mine.map((x) => <option key={x.id} value={x.id}>
                {x.title}</option>)}</optgroup>}
            <optgroup label="Other samples">
              {rest.map((x) => <option key={x.id} value={x.id}>
                {x.title}</option>)}</optgroup>
          </select>
        </label>
      </div>
      <input ref={input} type="file" multiple hidden
        accept=".pdf,.zip,application/pdf,application/zip,image/*"
        aria-label="Choose files to read" onChange={(e) => {
          void runFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }} />
      <input ref={cam} type="file" accept="image/*" capture="environment"
        hidden aria-label="Take a photo of a document" onChange={(e) => {
          void runFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }} />
      <p className={s.honest}>{DEMO_STATEMENT}</p>
      <p role="status" className={s.muted}>
        {busy ? "Reading..." : note}</p>
    </section>
  );
}

/** The dropzone as a bar above a page's own content. */
export function DropBar(p: { target: Target; subject?: string | null;
  label?: string | undefined }) {
  return (
    <div className={s.dropBar}>
      <DropDocument target={p.target} subject={p.subject ?? null}
        label={p.label} compact />
    </div>
  );
}
