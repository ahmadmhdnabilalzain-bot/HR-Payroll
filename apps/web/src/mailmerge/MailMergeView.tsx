import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Unavailable } from "./Unavailable";
import type { ViewProps } from "../kernel/ui";
import { BatchList, BatchPage } from "./Batches";
import { Bulk } from "./Bulk";
import { Editor } from "./Editor";
import { Library } from "./Library";
import { mayMerge } from "./model";

/**
 * `#/mailmerge`: the letter library and mail merge. The shell lets any
 * role reach an unlisted path, so the role is checked here.
 *
 *   #/mailmerge                  library (search, categories, cards)
 *   #/mailmerge/t/<id|new>       template editor with field picker
 *   #/mailmerge/bulk/<id>        choose people, make the letters
 *   #/mailmerge/batches          every batch
 *   #/mailmerge/batch/<id>       one batch's result list
 */
export function MailMergeView(p: ViewProps) {
  const { state } = useDemo();
  const { t } = useLocale();
  const [page, id] = p.rest;
  if (!mayMerge(state.role)) {
    return <Unavailable />;
  }
  switch (page) {
    case undefined: return <Library />;
    case "t": return <Editor key={id} id={id ?? "new"} />;
    case "bulk": return <Bulk key={id} id={id ?? ""} />;
    case "batches": return <BatchList />;
    case "batch": return <BatchPage key={id} id={id ?? ""} />;
    default: return <Unavailable back={{ label: t("mailmerge.back"),
      href: hrefOf("mailmerge") }} />;
  }
}
