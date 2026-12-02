import { fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import { useDemo } from "../../demo/state";
import { downloadText } from "../../lib/download";
import { world } from "../../payables/world";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { amountsHidden, useMaskText } from "../../ui/mask";
import { Money } from "../../ui/Money";
import { useToast } from "../../ui/Toast";
import { useBooks } from "../api";
import { Alert, useSend } from "./Bits";
import { fileBatchOf, layoutsAvailable, previewBatch } from "./files";
import { payxWorld } from "./model";
import { useSay } from "./words";
import styles from "./payx-pages.module.css";
import s from "../../ledger/ledger.module.css";

/**
 * Payment files: a signed-off batch in a bank layout. The file is a
 * proposal to take to the company's bank; nothing says the bank accepts
 * it. The preview cuts every IBAN and, while amounts are hidden (and for
 * the IT manager), masks every figure; the download waits until amounts
 * are shown. Making a file is one entry in the trail.
 */
export function FilesTab() {
  const { api, log } = useBooks();
  const { state } = useDemo();
  const say = useSay();
  const send = useSend();
  const toast = useToast();
  const mask = useMaskText();
  const w = world(api.s.payables);
  const ready = w.batches.filter((x) => x.state === "signed-off" ||
    x.state === "paid");
  const layouts = useMemo(layoutsAvailable, []);
  const [pick, setPick] = useState("");
  const [lay, setLay] = useState(layouts[0]?.id ?? "");
  const [tried, setTried] = useState<string | null>(null);
  const batch = ready.find((x) => x.id === pick);
  const layout = layouts.find((x) => x.id === lay);
  const fb = batch === undefined ? undefined
    : fileBatchOf(w, batch, api.today, payxWorld(log));
  const total = fb === undefined ? 0n
    : fb.batch.lines.reduce((a, l) => a + l.amount, 0n);
  const hidden = amountsHidden(state);
  const preview = fb === undefined || layout === undefined ? ""
    : layout.build(previewBatch(fb.batch)).text;
  const make = (): void => {
    if (fb === undefined || layout === undefined || hidden) return;
    const f = layout.build(fb.batch);
    const why = send({ kind: "payx-file", batchRef: fb.batch.ref,
      layout: layout.id });
    setTried(why);
    if (why !== null) return;
    downloadText(f.fileName, f.text, "text/plain;charset=utf-8");
    toast.show(say("files.made", { name: f.fileName }));
  };
  return (
    <Card as="section" ariaLabel={say("files.title")} pad="md">
      <SectionHeader title={say("files.title")} />
      <p className={s.note}>{say("files.note")}</p>
      {ready.length === 0 ? <p className={s.note}>{say("files.none")}</p> : (
        <div className={styles.fields}>
          <div className={s.field}>
            <label htmlFor="pf-batch">{say("files.batch")}</label>
            <select id="pf-batch" className={s.select} value={pick}
              onChange={(e) => setPick(e.target.value)}>
              <option value="">{say("form.pick")}</option>
              {ready.map((x) => <option key={x.id} value={x.id}>
                {x.ref}</option>)}
            </select>
          </div>
          <div className={s.field}>
            <label htmlFor="pf-lay">{say("files.layout")}</label>
            <select id="pf-lay" className={s.select} value={lay}
              onChange={(e) => setLay(e.target.value)}>
              {layouts.map((x) => <option key={x.id} value={x.id}>
                {x.label}</option>)}
            </select>
          </div>
        </div>)}
      {fb !== undefined && (
        <div className={styles.stack}>
          <p className={s.note}>{say("files.total")}{" "}
            <Money value={fils(total)} size="sm" tween={false} />
            {" · "}{say("files.lines", { n: fb.batch.lines.length })}</p>
          {fb.missing.length > 0 && <p className={s.alert} role="alert">
            {say("files.missing", { names: fb.missing.join(", ") })}</p>}
          {fb.credited.length > 0 && <p className={s.alert} role="alert">
            {say("files.credited", { bills: fb.credited.join(", ") })}</p>}
          <Card variant="flat" pad="md">
            <SectionHeader level={3} title={say("files.preview")} />
            <pre className={`${s.mono} ${styles.preview}`} dir="ltr"
              tabIndex={0} aria-label={say("files.preview")}>
              {mask(preview)}</pre>
            <p className={s.note}>{hidden ? say("files.hidden")
              : say("files.ibans")}</p>
          </Card>
          <Alert code={tried} say={say} />
          <div className={styles.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={hidden || !api.canAct || state.role === "it" ||
                fb.batch.lines.length === 0} onClick={make}>
              {say("files.download")}</button>
          </div>
        </div>)}
    </Card>
  );
}
