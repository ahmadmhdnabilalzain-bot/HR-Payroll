import { useDemo } from "../demo/state";
import { PageFoot, PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import { BatchPage } from "./BatchPage";
import { Flow } from "./Flow";
import { Overview } from "./Overview";
import { ImportSettingsPage } from "./SettingsPage";
import { useSay } from "./shared";
import s from "./dataimport.module.css";

/**
 * `#/dimport`: data import.
 *
 *   #/dimport                 batches and what imports hold
 *   #/dimport/people          people file: pick, map, dry run, commit
 *   #/dimport/balances        opening balances file, the same steps
 *   #/dimport/batch/<no>      one batch: rows, history, roll back
 *   #/dimport/settings        the roll back setting
 *
 * HR and the General manager only; any other role, the IT manager
 * included, reads that the page is not open to it.
 */
export function DataImportView(p: ViewProps) {
  const say = useSay();
  const { state } = useDemo();
  if (state.role !== "hr" && state.role !== "gm") {
    return (
      <section className={s.frame}>
        <PageHead title={say("title")} />
        <p className={s.note} role="status" data-testid="di-outside">
          {say("outside")}</p>
        <PageFoot />
      </section>
    );
  }
  const [page, id] = p.rest;
  if (page === "people") return <Flow key="people" kind="people" />;
  if (page === "balances") return <Flow key="balances" kind="balances" />;
  if (page === "settings") return <ImportSettingsPage />;
  if (page === "batch" && id !== undefined) {
    return <BatchPage key={id} no={Number(id)} />;
  }
  return <Overview />;
}
