// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { geo as en } from "../en/geo";
import type { ArOf } from "../types";

export const geo: ArOf<typeof en> = {
  title: "قواعد السياج الجغرافي لتسجيل الحضور",
  what: "عند التفعيل، يُفحص كل تسجيل حضور مقابل مواقع العمل. قد يمنع " +
    "الموقع التسجيل، أو يطلب سببًا، أو يُبلّغ الموارد البشرية عنه.",
  defaultNote: "مُعطّلة افتراضيًا. وما دامت مُعطّلة يعمل تسجيل الحضور " +
    "كما يعمل الآن.",
  isOn: "قواعد السياج الجغرافي مُفعّلة.",
  isOff: "قواعد السياج الجغرافي مُعطّلة.",
  turnOn: "تفعيل قواعد السياج الجغرافي",
  turnOff: "تعطيل قواعد السياج الجغرافي",
  privacy: "يُقرأ موقعك مرة واحدة فقط، في لحظة تسجيل الوصول أو " +
    "المغادرة، ولا يُحفظ منه إلا نتيجة المكان. لا تُخزَّن الإحداثيات أبدًا.",
};

declare module "../types" {
  interface ArCatalogParts { geo: typeof geo }
}
