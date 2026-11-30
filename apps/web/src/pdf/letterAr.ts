/**
 * The catalogue letters in Arabic. The English text lives in the demo
 * package (request templates and the setup letter catalogue); the
 * Arabic is kept here, keyed by the template's id, with the same
 * {placeholders}, so a letter file written in Arabic reads the same
 * facts. NEEDS NATIVE REVIEW: authored by Claude, not yet read by a
 * native speaker.
 */

const ISSUED = "صدر هذا الخطاب عن الشركة بناءً على الطلب.";

/** Request templates (the "Ask" catalogue), by template id. */
export const REQUEST_LETTER_AR: Readonly<Record<string, {
  name: string; body: string }>> = {
  "tpl-salary-certificate": { name: "شهادة راتب", body:
    "يشهد هذا الخطاب بأن {employee name}، رقمه الوظيفي " +
    "{employee number}، يعمل في {company} منذ {joining date} بوظيفة " +
    "{job title}، {grade}.\n\nراتبه الشهري بموجب عقد العمل هو " +
    `{salary}.\n\nالغرض: {purpose}. ${ISSUED}` },
  "tpl-employment-proof": { name: "إثبات عمل", body:
    "يشهد هذا الخطاب بأن {employee name}، {nationality}، رقم الهوية " +
    "الإماراتية {emirates id}، يعمل في {company} بوظيفة {job title} " +
    `منذ {joining date}.\n\nالغرض: {purpose}. ${ISSUED}` },
  "tpl-bank-letter": { name: "خطاب للبنك", body:
    "{employee name}، رقمه الوظيفي {employee number}، يعمل في " +
    "{company} بوظيفة {job title} منذ {joining date}، وراتبه الشهري " +
    `{salary} بموجب عقد العمل.\n\nالغرض: {purpose}. ${ISSUED}` },
  "tpl-visa-letter": { name: "خطاب تأشيرة أو سفارة", body:
    "{employee name}، من جنسية {nationality} ويحمل جواز السفر " +
    "{passport}، يعمل في {company} بوظيفة {job title} منذ " +
    "{joining date}.\n\nلا تمانع الشركة في هذه الرحلة وتتوقع عودة " +
    "{employee name} إلى العمل بعدها. صدر هذا الخطاب للغرض المذكور: " +
    "{purpose}." },
  "tpl-noc": { name: "خطاب عدم ممانعة", body:
    "لا تمانع {company} في {purpose}، وذلك للموظف {employee name}، " +
    "{job title}، رقمه الوظيفي {employee number}.\n\nلا يُلزم هذا " +
    `الخطاب الشركة بشيء آخر. ${ISSUED}` },
  "tpl-experience": { name: "خطاب خبرة", body:
    "يشهد هذا الخطاب بأن {employee name} عمل في {company} بوظيفة " +
    "{job title}، {grade}، من {joining date} حتى تاريخ هذا " +
    `الخطاب.\n\nالغرض: {purpose}. ${ISSUED}` },
  "tpl-address-proof": { name: "إثبات عنوان", body:
    "يشهد هذا الخطاب بأن {employee name}، رقم الهوية الإماراتية " +
    "{emirates id}، يعمل في {company}، أبوظبي، بوظيفة {job title}." +
    `\n\nالغرض: {purpose}. ${ISSUED}` },
  "tpl-access": { name: "صلاحية أو تغيير دور", body:
    "{employee name}، {job title}، يطلب هذه الصلاحية من أجل: " +
    "{purpose}." },
};

/** The one line every IT request template carries. */
export const IT_BODY_AR = "{employee name}، {job title}، يطلب هذا من " +
  "قسم تقنية المعلومات.";

/**
 * The setup catalogue letters (`lttpl-<kind>`): their own placeholders
 * ({addressee}, {name}, {number}, {job}, {joined}, {salary},
 * {purpose}) and {company}, which is the client's own name.
 */
export const CATALOGUE_LETTER_AR: Readonly<Record<string, {
  name: string; body: string }>> = {
  "lttpl-salary-certificate": { name: "شهادة راتب", body:
    "إلى {addressee}. يؤكد هذا الخطاب أن {name} ({number}) يعمل في " +
    "{company} بوظيفة {job}، وقد انضم في {joined}. الراتب الشهري: " +
    "{salary}. صدر بناءً على طلب الموظف من أجل {purpose}." },
  "lttpl-noc": { name: "خطاب عدم ممانعة", body:
    "إلى {addressee}. لا تمانع {company} في أن يتقدم {name}، {job}، " +
    "بطلب من أجل {purpose}. لا يُلزم هذا الخطاب الشركة بشيء آخر." },
  "lttpl-experience": { name: "خطاب خبرة", body:
    "إلى {addressee}. عمل {name} ({number}) في {company} بوظيفة " +
    "{job}، وقد انضم في {joined}. صدر من أجل {purpose}." },
};

const FIELD = /\{([a-z ]+)\}/g;
const fieldsOf = (s: string): string[] => [...s.matchAll(FIELD)]
  .map((m) => m[1]!).sort();

/** The Arabic body for a request template, or null if none is kept. */
export function requestBodyAr(tpl: { id: string; body: string }):
  string | null {
  const hit = REQUEST_LETTER_AR[tpl.id];
  if (hit !== undefined) return hit.body;
  return tpl.id.startsWith("tpl-it-") ? IT_BODY_AR : null;
}

export const requestNameAr = (id: string): string | null =>
  REQUEST_LETTER_AR[id]?.name ?? null;

/** The same placeholders on both sides: the Arabic reads the same
 * facts as the English (used by the tests). */
export const sameFields = (en: string, ar: string): boolean =>
  fieldsOf(en).join("|") === fieldsOf(ar).join("|");

/** The catalogue letter body in Arabic, with the client's name in. */
export function catalogueBodyAr(id: string, company: string):
  string | null {
  const hit = CATALOGUE_LETTER_AR[id];
  return hit === undefined ? null
    : hit.body.replaceAll("{company}", company);
}
