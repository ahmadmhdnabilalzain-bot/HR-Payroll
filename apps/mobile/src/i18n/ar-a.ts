// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { enA } from "./en-a";
import type { Msg } from "./types";

export const arA: Record<keyof typeof enA, Msg> = {
  "leave.errType": "اختر نوع الإجازة.",
  "leave.errStart": "اكتب أول يوم بالشكل YYYY-MM-DD، مثل 2026-12-01.",
  "leave.errEnd": "اكتب آخر يوم بالشكل YYYY-MM-DD، مثل 2026-12-03.",
  "leave.errOrder": "لا يمكن أن يسبق آخر يوم أول يوم.",
  "leave.datePlaceholder": "YYYY-MM-DD",
  "sign.webHint": "يتم التوقيع على الويب.",
  "today.at": "{what} الساعة {time}",
  "payslips.hideNow": "المبالغ مخفية بحسب إعدادك.",
};
