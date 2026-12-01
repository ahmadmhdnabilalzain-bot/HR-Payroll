import type { DirEvent } from "@payroll/engine";
import { settingOf as dirSetting } from "../directory-sync/model";
import type { EpEvent } from "../esign-provider/state";
import { settingOf as epSetting } from "../esign-provider/model";
import type { NcEvent } from "../notice-channels/model";
import { settingOf as ncSetting } from "../notice-channels/model";
import type { SwitchedOn } from "./mirror";

/** The three logs the switches are read from (the demo store carries them). */
export interface SwitchedSource {
  dirLog: readonly DirEvent[];
  noticeChannels: { log: readonly NcEvent[] };
  epLog: readonly EpEvent[];
}

/** Each feature's switch, read from its own append-only log. */
export function switchedFrom(s: SwitchedSource): SwitchedOn {
  return {
    "directory-sync": dirSetting(s.dirLog).on,
    "notice-channels": ncSetting(s.noticeChannels.log).on,
    "esign-provider": epSetting(s.epLog).enabled,
  };
}
