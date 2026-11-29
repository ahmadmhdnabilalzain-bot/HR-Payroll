import type { ViewProps } from "../../views";
import { Closed } from "./parts";
import { Emiratisation } from "./Emiratisation";
import { OrgMerge, SharedDrafts } from "./OrgMerge";
import { PayEquity } from "./PayEquity";
import { Settings } from "./Settings";
import { WhatIf } from "./WhatIf";

/**
 * `#/intel`: workforce intelligence. The shell lets any role reach an
 * unlisted `#/intel/...` path, so every page checks the module's flag
 * and the role itself (and the chairman's read-only seat, which signs
 * in as the General manager).
 *
 *   #/intel/whatif            labour-law what-if (HR, General manager)
 *   #/intel/emiratisation     Emirati share and gap (HR, GM)
 *   #/intel/merge[/<draft>]   structure sandbox (HR)
 *   #/intel/merge-shared      shared drafts (GM full, chairman totals)
 *   #/intel/equity            pay equity (HR, GM)
 *   #/intel/settings          switches and settings (HR)
 */
export function IntelView(p: ViewProps) {
  const [page, id] = p.rest;
  switch (page) {
    case undefined:
    case "whatif": return <WhatIf />;
    case "emiratisation": return <Emiratisation />;
    case "merge": return <OrgMerge key={id} draftId={id} />;
    case "merge-shared": return <SharedDrafts key={id} draftId={id} />;
    case "equity": return <PayEquity />;
    case "settings": return <Settings />;
    default: return <Closed off={false} />;
  }
}
