import { Suspense } from "react";
import { hrefOf, navigate } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { maySee } from "../../ledger/LedgerView";
import { Outside } from "../../shell/Outside";
import { TabsBar } from "../../ui/TabsBar";
import { Loading, PageHead } from "../../ui/templates";
import { CreditTab } from "./CreditTab";
import { FilesTab } from "./FilesTab";
import { FxTab } from "./FxTab";
import { useSay } from "./words";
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
      <TabsBar label={say("tabs")} activeId={tab}
        items={TABS.map((id) => ({ id, label: say(`tab.${id}`) }))}
        closeLabel={(t) => t}
        onSelect={(id) => navigate("books", "payables",
          ...(id === "fx" ? [] : [id]))} />
      <Suspense fallback={<Loading label={say("loading")} page />}>
        {tab === "fx" ? <FxTab /> : tab === "credit" ? <CreditTab />
          : <FilesTab />}
      </Suspense>
    </div>
  );
}
