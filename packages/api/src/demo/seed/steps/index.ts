import type { SeedStep } from "../context";
import { accountsStep } from "./accounts";
import { documentsStep, emiratisationStep } from "./documents";
import { exitStep, settlementStep } from "./exits";
import { expensesStep, pendingClaimStep } from "./expenses";
import { goalsStep, tasksStep } from "./goals";
import { hireStep, hiringStep, offerStep } from "./hiring";
import { leaveRequestsStep, leaveSetupStep } from "./leave";
import { draftRunStep, payrollStep, raiseStep } from "./payroll";
import { peopleStep } from "./people";
import { attendanceStep, rosterStep } from "./time";
import { usersStep } from "./users";
import { channelsStep, wfhStep } from "./wfh";

/**
 * The seed, one step per module part, in clock order (each step's
 * `at`). A module merged later adds its step here and its row in
 * docs/ops/demo-environment.md.
 */
export const SEED_STEPS: readonly SeedStep[] = [
  accountsStep, peopleStep, usersStep, leaveSetupStep, channelsStep,
  documentsStep, emiratisationStep, goalsStep, hiringStep,
  exitStep, leaveRequestsStep, raiseStep, offerStep, expensesStep,
  payrollStep, settlementStep, pendingClaimStep,
  attendanceStep, rosterStep, wfhStep,
  draftRunStep, hireStep, tasksStep,
];
