import { featureOn } from "../feature-switch/mirror";
import { enabled } from "../tenant/modules";

/** The Payment status tab and page belong to this module. */
export const STATUS_MODULE = "bank-status";

/**
 * The status tab and page need their module and the "bank-direct" Setup
 * switch. Off means "not on for your company" for every seat, checked
 * before the seat (see Refused.tsx and BankChannelView.tsx).
 */
export const statusOn = (): boolean => enabled(STATUS_MODULE) &&
  featureOn("bank-direct");
