import { Suspense, useEffect, useRef, useState } from "react";
import { ExplainPanel } from "../../components/explain";
import { useClockActions } from "../../clock/useClock";
import { useRunDetail } from "../../demo/useRunDetail";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { ShareWithPro } from "../../pro/ShareWithPro";
import { expiryFeed } from "../../people/expiry/model";
import b from "../../ui/button.module.css";
import { useModal } from "../../ui/presence";
import { useToast } from "../../ui/Toast";
import { clearHost, usePendingHost, type Pending } from "./host";
import type { Offer } from "./types";
import s from "./actions.module.css";

/**
 * The shell's one place for what an action opens: the explain panel,
 * the share-with-PRO sheet, the clock's own flow and the confirmation
 * a state-changing action waits for. Mounted once, beside the palette.
 */
export function ActionHost() {
  const req = usePendingHost();
  if (req === null) return null;
  return <Host key={req.n} req={req} />;
}

function Host(p: { req: NonNullable<Pending> }) {
  const r = p.req;
  switch (r.kind) {
    case "confirm": return <Confirm offer={r.offer} />;
    case "explain-net": return (
      <Suspense fallback={null}><ExplainNet personId={r.personId} />
      </Suspense>);
    case "clock-in": return <ClockIn />;
    case "share-pro": return <SharePro rowId={r.rowId} />;
  }
}

/** The working for one person's net pay, in the shared explain panel. */
function ExplainNet(p: { personId: string }) {
  const d = useRunDetail();
  const ex = d.explain[`person:${p.personId}`];
  useEffect(() => {
    if (ex === undefined) clearHost();
  }, [ex]);
  if (ex === undefined) return null;
  return <ExplainPanel explanation={ex} onClose={clearHost} />;
}

/** The clock page's own flow (notice, capture, two-minute undo). */
function ClockIn() {
  const c = useClockActions();
  const began = useRef(false);
  useEffect(() => {
    if (began.current) return;
    began.current = true;
    c.begin("in");
  }, [c]);
  // Done once the day shows a start; a closed sheet leaves nothing open.
  useEffect(() => {
    if (began.current && c.view.phase !== "not-in") clearHost();
  }, [c.view.phase]);
  return <>{c.sheets}</>;
}

/** The PRO sheet itself: review the package, then Send to PRO. */
function SharePro(p: { rowId: string }) {
  const { data, state } = useDemo();
  const row = expiryFeed(data, state).find((x) => x.id === p.rowId);
  useEffect(() => {
    if (row === undefined) clearHost();
  }, [row]);
  if (row === undefined) return null;
  return <ShareWithPro row={row} autoOpen onClosed={clearHost} />;
}

/**
 * "This will ..., Confirm / Cancel": the step every action that
 * changes records waits for. Confirm runs it and says so in a toast
 * with Undo; Cancel and Escape change nothing.
 */
function Confirm(p: { offer: Offer }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(true);
  const toast = useToast();
  const shown = useModal(ref, open);
  const done = (): void => setOpen(false);
  useEffect(() => {
    if (!shown) clearHost();
  }, [shown]);
  const { t } = useLocale();
  const go = (): void => {
    const out = p.offer.run();
    if (out !== undefined) toast.show(out.message, out.undo);
    done();
  };
  return (
    <dialog ref={ref} className={s.confirm} onClose={done}
      aria-labelledby="act-confirm-title"
      aria-describedby="act-confirm-what">
      {shown && (
        <div className={s.box}>
          <h2 id="act-confirm-title" className={s.title}>
            {p.offer.title}?</h2>
          <p id="act-confirm-what" className={s.what}>
            {p.offer.preview}</p>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={done}>{t("swMisc.actCancel")}</button>
            <button type="button" className={`${b.btn} ${b.primary}`}
              autoFocus onClick={go}>{t("swMisc.actConfirm")}</button>
          </div>
        </div>
      )}
    </dialog>
  );
}
