import type { z } from "zod";
import {
  ExitNoticeOverrideUpdate,
  ExitPolicyUpdate,
  ExitPolicyView,
  ExitSignatureInput,
  ExitSignatureView,
} from "./exit-policy";

/** Exit settings and the settlement signature (OpenAPI, EXAMPLES). */
export const EXIT_POLICY_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  ExitPolicyView, ExitPolicyUpdate, ExitNoticeOverrideUpdate,
  ExitSignatureInput, ExitSignatureView,
};
