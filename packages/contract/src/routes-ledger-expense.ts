import {
  ClaimLedgerList,
  ClaimLedgerQuery,
  ExpenseGroupAccountSet,
  ExpenseGroupList,
  ExpenseGroupParams,
  ExpenseGroupRead,
} from "./ledger-expense";
import { EntityQuery } from "./ledger-posting";
import { ALL_ROLES, ten, type RouteDef } from "./route-def";

/**
 * Expense claims in the ledger (LEDGER 24bn). Every role may call; a
 * finance grant on the named entity decides (spec 3.11), so a member
 * with no grant gets GRANT_REQUIRED.
 */
export const LEDGER_EXPENSE_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "listExpenseGroupAccounts", method: "GET",
    path: "/v1/ledger/expense-groups", query: EntityQuery,
    response: ExpenseGroupList }),
  ten(ALL_ROLES, { id: "setExpenseGroupAccount", method: "PUT",
    path: "/v1/ledger/expense-groups/{group}", params: ExpenseGroupParams,
    body: ExpenseGroupAccountSet, response: ExpenseGroupRead }),
  ten(ALL_ROLES, { id: "listExpenseClaimLedger", method: "GET",
    path: "/v1/ledger/expense-claims", query: ClaimLedgerQuery,
    response: ClaimLedgerList }),
];
