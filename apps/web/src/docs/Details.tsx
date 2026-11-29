import { hrefOf } from "../demo/route";
import { CHAIRMAN } from "../demo/sign-in";
import { useDemo } from "../demo/state";
import { useMaskText } from "../ui/mask";
import b from "../ui/button.module.css";
import { mayAudit, mayReveal } from "./access";
import { shownKey } from "./docs-state";
import { longDate } from "./facts";
import { numberFor } from "./port";
import type { DocRecord, Viewer } from "./types";
import s from "./docs.module.css";

/** What the file says against what is on record: the flags. */
export function Flags(p: { doc: DocRecord }) {
  const d = p.doc;
  const expiry = d.linked.find((x) => x.label === "Expiry item");
  const out: { tone: "stop" | "warn"; text: string }[] = [];
  if (d.daysLeft !== null && d.daysLeft < 0) out.push({ tone: "stop",
    text: `Expired ${-d.daysLeft} ${-d.daysLeft === 1 ? "day" : "days"} ` +
      "ago. The paper on file has ended." });
  else if (d.daysLeft !== null && d.daysLeft <= 30) out.push({
    tone: "warn", text: `Ends in ${d.daysLeft} ${d.daysLeft === 1 ? "day"
      : "days"}.` });
  if (d.mismatch) out.push({ tone: "warn", text: "The number on the " +
    "file differs from the number on the record. Check which is right." });
  if (out.length === 0) return null;
  return (
    <div className={s.flags} role="region" aria-label="Checks">
      {out.map((f) => (
        <p key={f.text} className={s.flag} data-tone={f.tone}>
          <span>{f.text}</span>
          {expiry !== undefined && f.tone === "stop" && (
            <a className={`${b.btn} ${b.secondary}`} href={expiry.href}>
              Start the renewal</a>)}
          {d.mismatch && f.tone === "warn" && d.holderId !== null && (
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("people", d.holderId)}>Open the record</a>)}
        </p>
      ))}
    </div>
  );
}

function openedBy(d: DocRecord, s0: ReturnType<typeof useDemo>["state"],
  name: (id: string) => string): string[] {
  const by = new Map<string, { n: number; on: string }>();
  for (const o of s0.docOpens) {
    if (o.docId !== d.id || o.refused) continue;
    const k = o.chairman === true ? "chairman" : o.by;
    const x = by.get(k);
    by.set(k, { n: (x?.n ?? 0) + 1, on: o.on });
  }
  return [...by].map(([id, x]) => `${id === "chairman"
    ? CHAIRMAN.name.en : name(id)}, ${longDate(x.on)}` +
    (x.n > 1 ? ` (${x.n} times)` : ""));
}

/** The metadata panel: type, number, dates, holder, source, who added
 * it, who opened it (HR and the GM), the versions, what it links to. */
export function Details(p: { doc: DocRecord; viewer: Viewer;
  shown: boolean }) {
  const { data, state, dispatch } = useDemo();
  const mask = useMaskText();
  const d = p.doc;
  const name = (id: string): string => data.employee(id).name.en;
  const reveal = mayReveal(p.viewer, d);
  const key = shownKey(p.viewer.id, d.id);
  const opened = mayAudit(p.viewer) ? openedBy(d, state, name) : null;
  const num = numberFor(d, p.shown);
  const toggle = (): void => dispatch({ type: "doc", op: p.shown
    ? { op: "hide", key }
    : { op: "show", key, docId: d.id, by: p.viewer.id,
      on: data.expiry.asOf } });
  return (
    <>
      <section className={s.card} aria-label="Read from the file">
        <h2>Read from the file</h2>
        <p className={s.summary}>{mask(d.summary)}</p>
        <p className={s.muted}>Read from the drawn sample page; check it
          against the record.</p>
      </section>
      <Flags doc={d} />
      <section className={s.card} aria-label="Details">
        <h2>Details</h2>
        <dl className={s.kv}>
          <div><dt>Type</dt><dd>{d.title}</dd></div>
          <div><dt>Holder</dt><dd>{d.holderId === null ? d.holderName
            : <a href={hrefOf("people", d.holderId)}>{d.holderName}</a>}
          </dd></div>
          {d.numberMasked !== null && (
            <div><dt>Number</dt><dd>
              <span data-doc-number="">{num}</span>
              {reveal && (
                <>{" "}<button type="button" className={`${b.btn} ${
                  b.quiet}`} onClick={toggle}>
                  {p.shown ? "Hide number" : "Show number"}</button></>
              )}
              {d.sensitive && !p.shown && (
                <span className={s.muted}>{reveal
                  ? " Showing it is logged." : " Partly hidden."}</span>
              )}
            </dd></div>
          )}
          {d.issuedOn !== null && <div><dt>Issued</dt>
            <dd>{longDate(d.issuedOn)}</dd></div>}
          {d.expiresOn !== null && <div><dt>Ends</dt>
            <dd>{longDate(d.expiresOn)}</dd></div>}
          <div><dt>Source</dt><dd>{d.source}</dd></div>
          <div><dt>Added by</dt><dd>{d.uploadedBy === null
            ? "Not recorded"
            : `${name(d.uploadedBy)}${d.uploadedOn === null ? ""
              : `, ${longDate(d.uploadedOn)}`}`}</dd></div>
          <div><dt>File</dt><dd>{d.fileName}, {d.pages} {d.pages === 1
            ? "page" : "pages"}</dd></div>
          {opened !== null && (
            <div><dt>Opened by</dt><dd>{opened.length === 0
              ? "No one yet in this demo" : (
                <ul className={s.list}>{opened.map((o) =>
                  <li key={o}>{o}</li>)}</ul>)}</dd></div>
          )}
        </dl>
      </section>
      <section className={s.card} aria-label="Versions">
        <h2>Versions</h2>
        <ol className={s.list}>
          {[...d.versions].reverse().map((v) => (
            <li key={v.version}>
              <span>Version {v.version}{v.version === d.versions.length
                ? " (current)" : ""}: {v.fileName}</span>
              <span className={s.muted}>{v.by === null
                ? v.note : `${v.note}, ${name(v.by)}${v.on === null ? ""
                  : `, ${longDate(v.on)}`}`}</span>
            </li>
          ))}
        </ol>
      </section>
      {d.linked.length > 0 && (
        <section className={s.card} aria-label="Linked items">
          <h2>Linked</h2>
          <ul className={s.list}>
            {d.linked.map((l) => (
              <li key={l.href}><a href={l.href}>{l.label}</a></li>))}
          </ul>
        </section>
      )}
    </>
  );
}
