import {
  DIRECTORY_DEFAULTS,
  INTRANET_DEFAULTS,
  type DirectoryEntry,
  type IntranetPage,
  type NewsPost,
} from "./intranet";

const ID = "00000000-0000-4000-8000-000000001711";
const USER = "00000000-0000-4000-8000-000000001712";
const AT = "2026-03-01T08:00:00.000Z";
const ALL = { allStaff: true, departmentIds: [], employeeIds: [],
  roles: [] };

const post: NewsPost = { id: ID, title: "Office move", titleAr: null,
  body: "We move on **1 April**.", bodyAr: null, audience: ALL,
  pinned: false, status: "published",
  author: { userId: USER, displayName: "HR" }, publishedAt: AT,
  createdAt: AT, updatedAt: AT, proposalId: null, arReviewed: false };

const page: IntranetPage = { id: ID, slug: "leave-policy",
  title: "Leave policy", titleAr: null, body: "Annual leave rules.",
  bodyAr: null, audience: ALL, isPolicy: true, status: "published",
  version: 1, updatedBy: USER, updatedAt: AT };

const entry: DirectoryEntry = { employeeId: ID,
  fullName: "Example Employee", fullNameAr: null, jobTitle: "Clerk",
  departmentName: "Ops", managerName: null, email: "e@example.com",
  workPhone: null };

const celebration = { kind: "anniversary" as const, employeeId: ID,
  fullName: "Example Employee", date: "2026-03-15", years: 6 };

/** One valid example per Plan 17 Task 5 schema. */
export const INTRANET_EXAMPLES: Readonly<Record<string, unknown>> = {
  NewsCreate: { title: "Office move", body: "We move.", audience: ALL,
    pinned: false },
  NewsUpdate: { title: "Office move (new date)" },
  NewsPost: post,
  NewsPostList: { items: [post] },
  PageCreate: { slug: "leave-policy", title: "Leave policy",
    body: "Annual leave rules.", audience: ALL, isPolicy: true,
    status: "published" },
  PageUpdate: { body: "Annual leave rules, updated." },
  IntranetPage: page,
  IntranetPageList: { items: [page] },
  PageVersionSummary: { version: 1, updatedBy: USER, updatedAt: AT },
  PageVersionList: { items: [{ version: 1, updatedBy: USER,
    updatedAt: AT }] },
  DirectoryPrefs: DIRECTORY_DEFAULTS,
  DirectoryEntry: entry,
  DirectoryList: { items: [entry] },
  Celebration: celebration,
  CelebrationList: { items: [celebration] },
  IntranetSettings: { ...INTRANET_DEFAULTS, version: 0 },
  IntranetSettingsUpdate: { ...INTRANET_DEFAULTS, version: 0 },
};
