import { z } from "zod";
import { Id, listOf, text, Timestamp } from "./primitives";
import { PersonRef } from "./org";
import { ScaleLevel } from "./talent-settings";

/** Plan 10 Task 2: skills matrix and succession readiness. */
const Status = z.enum(["active", "retired"]);

export const Skill = z.object({
  id: Id,
  name: z.string(),
  nameAr: z.string().nullable(),
  category: z.string().nullable(),
  status: Status,
});
export type Skill = z.infer<typeof Skill>;
export const SkillList = listOf(Skill);

export const SkillCreate = z.object({
  name: text(1, 80),
  nameAr: text(1, 80).optional(),
  category: text(1, 60).optional(),
});
export type SkillCreate = z.infer<typeof SkillCreate>;

export const SkillUpdate = z.object({
  name: text(1, 80).optional(),
  nameAr: text(1, 80).nullable().optional(),
  category: text(1, 60).nullable().optional(),
  status: Status.optional(),
});
export type SkillUpdate = z.infer<typeof SkillUpdate>;

const Level = z.number().int().min(1).max(10);

export const EmployeeSkillPut = z.object({
  selfLevel: Level.nullable().optional(),
  confirmedLevel: Level.nullable().optional(),
  note: text(0, 500).optional(),
}).refine((b) => b.selfLevel !== undefined ||
  b.confirmedLevel !== undefined, { message: "send a level" });
export type EmployeeSkillPut = z.infer<typeof EmployeeSkillPut>;

export const EmployeeSkillParams = z.object({ id: Id, skillId: Id });

export const EmployeeSkill = z.object({
  employeeId: Id,
  skillId: Id,
  selfLevel: z.number().int().nullable(),
  confirmedLevel: z.number().int().nullable(),
  confirmedBy: Id.nullable(),
  updatedAt: Timestamp,
});
export type EmployeeSkill = z.infer<typeof EmployeeSkill>;

export const SkillsMatrixQuery = z.object({
  departmentId: Id.optional(),
  skillId: Id.optional(),
});

export const SkillsMatrix = z.object({
  scale: z.array(ScaleLevel),
  skills: z.array(Skill),
  rows: z.array(z.object({
    employeeId: Id,
    name: z.string(),
    departmentId: Id.nullable(),
    jobTitle: z.string(),
    levels: z.array(z.object({
      skillId: Id,
      selfLevel: z.number().int().nullable(),
      confirmedLevel: z.number().int().nullable(),
    })),
  })),
});
export type SkillsMatrix = z.infer<typeof SkillsMatrix>;

export const Readiness = z.enum(["ready-now", "ready-1-2-years",
  "ready-later"]);
export type Readiness = z.infer<typeof Readiness>;

export const SuccessionCandidateInput = z.object({
  employeeId: Id,
  readiness: Readiness,
  note: text(0, 500).optional(),
});

const RequiredSkill = z.object({ skillId: Id, level: Level });

export const SuccessionPlanCreate = z.object({
  title: text(1, 120),
  incumbentEmployeeId: Id.optional(),
  departmentId: Id.optional(),
  requiredSkills: z.array(RequiredSkill).max(20),
  candidates: z.array(SuccessionCandidateInput).max(10),
});
export type SuccessionPlanCreate = z.infer<typeof SuccessionPlanCreate>;

export const SuccessionPlanUpdate = z.object({
  title: text(1, 120).optional(),
  incumbentEmployeeId: Id.nullable().optional(),
  departmentId: Id.nullable().optional(),
  requiredSkills: z.array(RequiredSkill).max(20).optional(),
  candidates: z.array(SuccessionCandidateInput).max(10).optional(),
  status: z.enum(["active", "archived"]).optional(),
});
export type SuccessionPlanUpdate = z.infer<typeof SuccessionPlanUpdate>;

export const SkillGap = z.object({
  skillId: Id,
  required: z.number().int(),
  confirmed: z.number().int().nullable(),
});
export type SkillGap = z.infer<typeof SkillGap>;

export const SUCCESSION_NOTE = "Readiness is a judgement recorded by HR. " +
  "Gaps compare recorded skill levels only. The product does not score " +
  "people.";

export const SuccessionPlan = z.object({
  id: Id,
  title: z.string(),
  incumbent: PersonRef.nullable(),
  departmentId: Id.nullable(),
  requiredSkills: z.array(RequiredSkill),
  candidates: z.array(PersonRef.extend({
    readiness: Readiness,
    note: z.string().nullable(),
    gaps: z.array(SkillGap),
  })),
  coverage: z.enum(["covered", "at-risk"]),
  status: z.enum(["active", "archived"]),
  updatedAt: Timestamp,
  note: z.literal(SUCCESSION_NOTE),
});
export type SuccessionPlan = z.infer<typeof SuccessionPlan>;
export const SuccessionPlanList = listOf(SuccessionPlan);
