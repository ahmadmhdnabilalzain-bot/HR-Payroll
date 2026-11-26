import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import {
  getMyPrefs,
  listCelebrations,
  listDirectory,
  putMyPrefs,
} from "../intranet/directory";
import {
  createNews,
  listNews,
  publishNews,
  updateNews,
  visiblePost,
  withdrawNews,
} from "../intranet/news";
import {
  createPage,
  getPage,
  listPages,
  listPageVersions,
  updatePage,
} from "../intranet/pages";
import {
  getIntranetSettings,
  putIntranetSettings,
} from "../intranet/settings";

/** Plan 17 intranet routes (Task 5). */
export function registerIntranetRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "listNews", listNews);
  register(app, deps, "getNews", (ctx: ReqCtx<unknown, unknown,
    { id: string }>) => visiblePost(ctx, ctx.params.id));
  register(app, deps, "createNews", createNews);
  register(app, deps, "updateNews", updateNews);
  register(app, deps, "publishNews", publishNews);
  register(app, deps, "withdrawNews", withdrawNews);
  register(app, deps, "listPages", listPages);
  register(app, deps, "getPage", getPage);
  register(app, deps, "createPage", createPage);
  register(app, deps, "updatePage", updatePage);
  register(app, deps, "listPageVersions", listPageVersions);
  register(app, deps, "listDirectory", listDirectory);
  register(app, deps, "getMyDirectoryPrefs", getMyPrefs);
  register(app, deps, "putMyDirectoryPrefs", putMyPrefs);
  register(app, deps, "listCelebrations", listCelebrations);
  register(app, deps, "getIntranetSettings", getIntranetSettings);
  register(app, deps, "putIntranetSettings", putIntranetSettings);
}
