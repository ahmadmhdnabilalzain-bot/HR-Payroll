import { Page } from "./Bits";
import type { Pur } from "./usePur";

export const MatchList = (_p: { pur: Pur }) => <Page title="MatchList" />;
export const MatchForm = (_p: { pur: Pur; orderId: string }) => <Page title="MatchForm" />;
export const MatchPage = (_p: { pur: Pur; id: string }) => <Page title="MatchPage" />;
