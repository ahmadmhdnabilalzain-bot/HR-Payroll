import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { checkHookCredential, intakeEmail } from "../inbound/intake";
import { getItem, listItems } from "../inbound/item-view";
import {
  getInboundSettings,
  putInboundSettings,
  rotateAddress,
} from "../inbound/mailbox";
import {
  acceptItem,
  dismissItem,
  downloadAttachment,
  openResignation,
} from "../inbound/review";

export function registerInboundRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getInboundSettings", getInboundSettings);
  register(app, deps, "putInboundSettings", putInboundSettings);
  register(app, deps, "rotateInboundAddress", rotateAddress);
  register(app, deps, "inboundEmailHook", intakeEmail,
    (c) => checkHookCredential(c.deps, c.rawHeader));
  register(app, deps, "listInboundItems", listItems);
  register(app, deps, "getInboundItem", getItem);
  register(app, deps, "downloadInboundAttachment", downloadAttachment);
  register(app, deps, "acceptInboundItem", acceptItem);
  register(app, deps, "openInboundResignation", openResignation);
  register(app, deps, "dismissInboundItem", dismissItem);
}
