import { z } from "zod";
import { Money } from "../primitives";
import { TraceLine } from "../trace";

/**
 * A possible fine or cost (Plan 11 Task 5 union, created first by
 * Plan 12): computed with its trace, not assessed with a reason, or
 * none. An unsourced figure is never shown as "0.00".
 */
export const Exposure = z.discriminatedUnion("status", [
  z.object({ status: z.literal("computed"), amount: Money,
    trace: z.array(TraceLine) }),
  z.object({ status: z.literal("not-assessed"), reason: z.string() }),
  z.object({ status: z.literal("none") }),
]);
export type Exposure = z.infer<typeof Exposure>;
