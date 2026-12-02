import { Suspense } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { maySee } from "../../ledger/LedgerView";
import { Outside } from "../../shell/Outside";
import { buttonClass } from "../../ui/Button";
import { Loading, PageHead } from "../../ui/templates";
import { CreditTab } from "./CreditTab";
import { FilesTab } from "./FilesTab";
import { FxTab } from "./FxTab";
import { useSay } from "./words";
import styles from "./payx-pages.module.css";
import s from "../../ledger/ledger.module.css";

export const TABS = ["fx", "credit", "files"] as const;
export type Tab = (typeof TABS)[number];

/** `#/books/payables[/credit|/files]`: the supplier extras. */
export function PayxPage(p: { rest: string[] }) {
  const { state } = useDemo();
  const say = useSay();
  if (!maySee(state)) return <Outside />;
  const tab: Tab = TABS.find((t) => t === p.rest[0]) ?? "fx";
  return (
    <div className={s.page}>
      <PageHead title={say("title")} lede={say("lede")}
        crumbs={[{ label: say("crumb"), href: hrefOf("books") }]} />
      <nav aria-label={say("tabs")} className={styles.tabs}>
        {TABS.map((id) => (
          <a key={id} className={buttonClass(id === tab ? "primary"
            : "quiet")} aria-current={id === tab ? "page" : undefined}
            href={hrefOf("books", "payables", ...(id === "fx" ? [] : [id]))}>
            {say(`tab.${id}`)}</a>))}
      </nav>
      <Suspense fallback={<Loading label={say("loading")} page />}>
        {tab === "fx" ? <FxTab /> : tab === "credit" ? <CreditTab />
          : <FilesTab />}
      </Suspense>
    </div>
  );
}
