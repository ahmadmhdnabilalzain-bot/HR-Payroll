/**
 * The demo's file drop (pure, demo only): a scheduled report delivered to
 * a fictional bank file server. No network, no SFTP, no file system.
 */
export type {
  Bilingual,
  DeliveryEvent,
  DeliveryResult,
  Destination,
  FailAt,
  FailReason,
  FileToDeliver,
  FileVars,
  InboxNote,
  NameResult,
  Outcome,
  Problem,
  ProblemCode,
  ProblemField,
  ServerListing,
} from "./model";
export { deliver, demoServerListing } from "./deliver";
export { fileName } from "./naming";
export { validateDestination } from "./rules";
export { PROBLEM_KEY, WORDS, bilingual, say } from "./words";
export type { Lang, WordKey } from "./words";
