import {
  DEMO_LABELS,
  isDemoLabelKey,
  type DemoEmployee,
} from "@payroll/demo-data";
import { count, idOf, tokenOf, type SeedCtx, type SeedStep } from "../context";
import { componentsOf, oldComponentsOf } from "../money";

/** Contract notice for every demo employee (the legal minimum). */
export const CONTRACT_NOTICE_DAYS = 30;

const label = (key: string, lang: "en" | "ar"): string =>
  isDemoLabelKey(key) ? DEMO_LABELS[lang][key] : key;

/** The most senior person of each department heads it. */
export function headsOf(es: DemoEmployee[]): Map<string, DemoEmployee> {
  const heads = new Map<string, DemoEmployee>();
  for (const e of es) {
    const h = heads.get(e.departmentId);
    if (h === undefined || e.grade > h.grade) heads.set(e.departmentId, e);
  }
  return heads;
}

async function departments(ctx: SeedCtx, owner: string): Promise<void> {
  for (const d of ctx.demo.departments) {
    const r = await ctx.api.call("createDepartment", owner, ctx.company,
      { body: { name: label(d.labelKey, "en"),
        nameAr: label(d.labelKey, "ar") } });
    ctx.ids.set(d.id, r.id);
    count(ctx, "departments");
  }
}

function createBody(ctx: SeedCtx, e: DemoEmployee, head: DemoEmployee) {
  return { number: e.number, fullName: e.fullName,
    ...(e.fullNameAr === null ? {} : { fullNameAr: e.fullNameAr }),
    email: e.email, departmentId: idOf(ctx, e.departmentId),
    ...(head.id === e.id ? {} : { managerId: idOf(ctx, head.id) }),
    jobTitle: label(`job.${e.jobKey}`, "en"), nationality: e.nationality,
    workerClass: e.workerClass, joiningDate: e.joiningDate,
    labourPersonId: e.labourPersonId,
    emiratesIdNumber: e.emiratesId.value };
}

async function employee(ctx: SeedCtx, owner: string, e: DemoEmployee,
  head: DemoEmployee): Promise<void> {
  const r = await ctx.api.call("createEmployee", owner, ctx.company,
    { body: createBody(ctx, e, head) });
  const id = r.id as string;
  ctx.ids.set(e.id, id);
  const salary = e.cases.includes("back-pay") ? oldComponentsOf(e)
    : componentsOf(e);
  await ctx.api.call("putEmployeeSalary", owner, ctx.company,
    { params: { id }, body: { components: salary } });
  // The employment pack starts 2022-02-02: earlier joiners, none.
  await ctx.api.call("putEmploymentTerms", owner, ctx.company, { params:
    { id }, body: { probationMonths: e.probationEndDate === null ? 0
      : e.probationMonths, contractNoticeDays: CONTRACT_NOTICE_DAYS } });
  if (e.iban !== null) {
    await ctx.api.call("putEmployeeBank", owner, ctx.company, { params:
      { id }, body: { routingCode: e.routingCode, iban: e.iban.value } });
  }
  count(ctx, "employees");
}

/** Departments, then heads first (managers exist before reports). */
export const peopleStep: SeedStep = {
  name: "people", at: "2026-09-01T06:00:00.000Z",
  async run(ctx) {
    const owner = tokenOf(ctx, "owner");
    await departments(ctx, owner);
    const heads = headsOf(ctx.demo.employees);
    const order = [...heads.values(), ...ctx.demo.employees.filter((e) =>
      heads.get(e.departmentId)!.id !== e.id)];
    for (const e of order) {
      await employee(ctx, owner, e, heads.get(e.departmentId)!);
    }
  },
};
