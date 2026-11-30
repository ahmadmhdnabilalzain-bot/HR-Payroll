import type { BiCell, BiDataset } from "./types";

/** Where a dataset's rows come from. The api never imports the web app. */
export interface ProviderCtx {
  companyId: string;
  /** Present for a database provider; fixtures ignore it. */
  tx?: import("../db/db").Db;
}

export interface DatasetProvider {
  datasets(): readonly BiDataset[];
  /** Every row, columns in the order of the dataset's descriptor. */
  rows(id: string, ctx: ProviderCtx): Promise<readonly (readonly BiCell[])[]>;
}

/** What the token says about its caller (resolved by the route). */
export interface FeedPrincipal {
  scopes: readonly string[];
  /** The role of whoever made the token; "it" is never allowed. */
  creatorRole: string | null;
  /** The token's dataset allow-list (default deny: empty reads none). */
  allowed: readonly string[];
}
