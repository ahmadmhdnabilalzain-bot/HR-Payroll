import { z } from "zod";
import { Audience } from "./library";
import { Id, IsoDate, listOf, Timestamp } from "./primitives";

/** Plan 17 Task 5: company news, pages, directory, celebrations. */
export const PostStatus = z.enum(["draft", "published", "withdrawn"]);
export type PostStatus = z.infer<typeof PostStatus>;

const Title = z.string().trim().min(1).max(160);

export const NewsCreate = z.object({
  title: Title,
  titleAr: Title.optional(),
  body: z.string().min(1).max(20000),
  bodyAr: z.string().min(1).max(20000).optional(),
  audience: Audience,
  pinned: z.boolean(),
}).strict();
export type NewsCreate = z.infer<typeof NewsCreate>;

export const NewsUpdate = NewsCreate.partial().strict();
export type NewsUpdate = z.infer<typeof NewsUpdate>;

export const NewsPost = z.object({
  id: Id,
  title: z.string(),
  titleAr: z.string().nullable(),
  body: z.string(),
  bodyAr: z.string().nullable(),
  /** null for roles other than owner and hr. */
  audience: Audience.nullable(),
  pinned: z.boolean(),
  status: PostStatus,
  author: z.object({ userId: Id, displayName: z.string() }),
  publishedAt: Timestamp.nullable(),
  createdAt: Timestamp,
  updatedAt: Timestamp,
  proposalId: Id.nullable(),
  arReviewed: z.literal(false),
});
export type NewsPost = z.infer<typeof NewsPost>;
export const NewsPostList = listOf(NewsPost);

export const PageSlug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/);
export const SlugParams = z.object({ slug: PageSlug });

export const PageCreate = z.object({
  slug: PageSlug,
  title: Title,
  titleAr: Title.optional(),
  body: z.string().min(1).max(100000),
  bodyAr: z.string().min(1).max(100000).optional(),
  audience: Audience,
  isPolicy: z.boolean(),
  status: PostStatus,
}).strict();
export type PageCreate = z.infer<typeof PageCreate>;

export const PageUpdate = PageCreate.omit({ slug: true }).partial()
  .strict();
export type PageUpdate = z.infer<typeof PageUpdate>;

export const IntranetPage = z.object({
  id: Id,
  slug: PageSlug,
  title: z.string(),
  titleAr: z.string().nullable(),
  body: z.string(),
  bodyAr: z.string().nullable(),
  audience: Audience.nullable(),
  isPolicy: z.boolean(),
  status: PostStatus,
  version: z.int().min(1),
  updatedBy: Id,
  updatedAt: Timestamp,
});
export type IntranetPage = z.infer<typeof IntranetPage>;
export const IntranetPageList = listOf(IntranetPage);

export const PageVersionSummary = z.object({ version: z.int().min(1),
  updatedBy: Id, updatedAt: Timestamp });
export const PageVersionList = listOf(PageVersionSummary);

function realDay(b: { month: number; day: number }): boolean {
  // 2024 is a leap year, so 29 February is allowed.
  const d = new Date(Date.UTC(2024, b.month - 1, b.day));
  return d.getUTCMonth() === b.month - 1;
}

export const Birthday = z.object({ month: z.int().min(1).max(12),
  day: z.int().min(1).max(31) }).refine(realDay,
  { message: "not a real day of that month" });

export const DirectoryPrefs = z.object({
  showEmail: z.boolean(),
  showPhone: z.boolean(),
  workPhone: z.string().regex(/^\+?[0-9 ]{6,20}$/).nullable(),
  showBirthday: z.boolean(),
  birthday: Birthday.nullable(),
}).strict();
export type DirectoryPrefs = z.infer<typeof DirectoryPrefs>;

export const DIRECTORY_DEFAULTS: DirectoryPrefs = { showEmail: true,
  showPhone: false, workPhone: null, showBirthday: false, birthday: null };

export const DirectoryEntry = z.object({
  employeeId: Id,
  fullName: z.string(),
  fullNameAr: z.string().nullable(),
  jobTitle: z.string(),
  departmentName: z.string().nullable(),
  managerName: z.string().nullable(),
  email: z.string().nullable(),
  workPhone: z.string().nullable(),
});
export type DirectoryEntry = z.infer<typeof DirectoryEntry>;
export const DirectoryList = listOf(DirectoryEntry);

export const DirectoryQuery = z.object({
  q: z.string().trim().min(1).max(80).optional(),
  departmentId: Id.optional(),
});

export const Celebration = z.object({
  kind: z.enum(["birthday", "anniversary"]),
  employeeId: Id,
  fullName: z.string(),
  date: IsoDate,
  years: z.int().nullable(),
});
export type Celebration = z.infer<typeof Celebration>;
export const CelebrationList = listOf(Celebration);

const DAY_MS = 86400000;
/** The most days one celebrations query may span (product default). */
export const CELEBRATIONS_MAX_DAYS = 62;

export const CelebrationsQuery = z.object({ from: IsoDate, to: IsoDate })
  .refine((q) => q.to >= q.from && (Date.parse(q.to) -
    Date.parse(q.from)) / DAY_MS < CELEBRATIONS_MAX_DAYS,
  { message: "at most 62 days", path: ["to"] });

export const IntranetSettingsBody = z.object({
  showAnniversaries: z.boolean(),
  showBirthdays: z.boolean(),
}).strict();
export const IntranetSettings = IntranetSettingsBody.extend({
  version: z.int().min(0) });
export type IntranetSettings = z.infer<typeof IntranetSettings>;
export const IntranetSettingsUpdate = IntranetSettingsBody.extend({
  version: z.int().min(0) }).strict();
export const INTRANET_DEFAULTS = { showAnniversaries: true,
  showBirthdays: true };
