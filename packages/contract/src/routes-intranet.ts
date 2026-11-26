import {
  CelebrationList,
  CelebrationsQuery,
  DirectoryList,
  DirectoryPrefs,
  DirectoryQuery,
  IntranetPage,
  IntranetPageList,
  IntranetSettings,
  IntranetSettingsUpdate,
  NewsCreate,
  NewsPost,
  NewsPostList,
  NewsUpdate,
  PageCreate,
  PageUpdate,
  PageVersionList,
  SlugParams,
} from "./intranet";
import { IdParams } from "./primitives";
import { ALL_ROLES, OWNER, PAYROLL, ten, type RouteDef } from "./route-def";

const NEWS = "/v1/intranet/news";
const PAGES = "/v1/intranet/pages";
const one = { params: IdParams };
const slug = { params: SlugParams };

/** Plan 17 Task 5: intranet news, pages, directory, celebrations. */
export const INTRANET_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "listNews", method: "GET", path: NEWS,
    response: NewsPostList }),
  ten(ALL_ROLES, { id: "getNews", method: "GET", path: `${NEWS}/{id}`,
    ...one, response: NewsPost }),
  ten(PAYROLL, { id: "createNews", method: "POST", path: NEWS,
    body: NewsCreate, response: NewsPost, status: 201 }),
  ten(PAYROLL, { id: "updateNews", method: "PATCH", path: `${NEWS}/{id}`,
    ...one, body: NewsUpdate, response: NewsPost }),
  ten(PAYROLL, { id: "publishNews", method: "POST",
    path: `${NEWS}/{id}/publish`, ...one, response: NewsPost }),
  ten(PAYROLL, { id: "withdrawNews", method: "POST",
    path: `${NEWS}/{id}/withdraw`, ...one, response: NewsPost }),
  ten(ALL_ROLES, { id: "listPages", method: "GET", path: PAGES,
    response: IntranetPageList }),
  ten(ALL_ROLES, { id: "getPage", method: "GET", path: `${PAGES}/{slug}`,
    ...slug, response: IntranetPage }),
  ten(PAYROLL, { id: "createPage", method: "POST", path: PAGES,
    body: PageCreate, response: IntranetPage, status: 201 }),
  ten(PAYROLL, { id: "updatePage", method: "PATCH",
    path: `${PAGES}/{slug}`, ...slug, body: PageUpdate,
    response: IntranetPage }),
  ten(PAYROLL, { id: "listPageVersions", method: "GET",
    path: `${PAGES}/{slug}/versions`, ...slug, response: PageVersionList }),
  ten(ALL_ROLES, { id: "listDirectory", method: "GET",
    path: "/v1/directory", query: DirectoryQuery, response: DirectoryList }),
  ten(ALL_ROLES, { id: "getMyDirectoryPrefs", method: "GET",
    path: "/v1/me/directory-prefs", response: DirectoryPrefs }),
  ten(ALL_ROLES, { id: "putMyDirectoryPrefs", method: "PUT",
    path: "/v1/me/directory-prefs", body: DirectoryPrefs,
    response: DirectoryPrefs }),
  ten(ALL_ROLES, { id: "listCelebrations", method: "GET",
    path: "/v1/intranet/celebrations", query: CelebrationsQuery,
    response: CelebrationList }),
  ten(PAYROLL, { id: "getIntranetSettings", method: "GET",
    path: "/v1/intranet/settings", response: IntranetSettings }),
  ten(OWNER, { id: "putIntranetSettings", method: "PUT",
    path: "/v1/intranet/settings", body: IntranetSettingsUpdate,
    response: IntranetSettings }),
];
