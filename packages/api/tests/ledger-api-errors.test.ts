import { describe, expect, it } from "vitest";
import { CodedError } from "../src/coded-error";
import { ApiError } from "../src/http/errors";
import { asApi, guarded } from "../src/ledger/api-errors";

describe("ledger refusals reach the client with their own code", () => {
  it("a finance code keeps its status; an unknown one stays internal",
    async () => {
      const a = asApi(new CodedError("PERIOD_MOVE", "no")) as ApiError;
      expect(a).toBeInstanceOf(ApiError);
      expect([a.code, a.status]).toEqual(["PERIOD_MOVE", 409]);
      const g = asApi(new CodedError("GRANT_REQUIRED", "x")) as ApiError;
      expect(g.status).toBe(403);
      const odd = new CodedError("SOMETHING_ELSE", "x");
      expect(asApi(odd)).toBe(odd);
      await expect(guarded(async () => {
        throw new CodedError("CLOSE_NOT_WAITING", "x");
      })).rejects.toMatchObject({ code: "CLOSE_NOT_WAITING", status: 409 });
    });
});
