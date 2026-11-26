import { describe, expect, it } from "vitest";
import {
  postmarkInbound,
  readAuthHeaders,
} from "../src/inbound/postmark-inbound";
import { INBOUND_BASIC, postmarkPayload } from "./helpers/email-in";

const h = (Name: string, Value: string) => ({ Name, Value });

describe("postmark inbound adapter", () => {
  it("reads the provider's own topmost Authentication-Results", () => {
    const mx = "mx.example";
    expect(readAuthHeaders([h("Authentication-Results", "mx.example; " +
      "spf=pass smtp.mailfrom=a.test; dkim=pass header.d=a.test; " +
      "dmarc=pass")], mx)).toMatchObject({ spf: "pass", dkim: "pass",
      dmarc: "pass", spfDomain: "a.test", dkimDomain: "a.test" });
    expect(readAuthHeaders([], mx)).toMatchObject({ spf: "none",
      dkim: "none", dmarc: "none" });
    expect(readAuthHeaders([h("Authentication-Results",
      "MX.example; spf=weird")], mx).spf).toBe("unknown");
  });
  it("I1: a forged header never gives a pass", () => {
    const mx = "mx.example";
    const forged = h("Authentication-Results", "attacker.example; " +
      "spf=pass smtp.mailfrom=a.test; dkim=pass header.d=a.test; " +
      "dmarc=pass");
    const real = h("Authentication-Results",
      "mx.example; spf=fail smtp.mailfrom=a.test; dkim=none; dmarc=fail");
    // Forged above the real one: unverified, not a pass.
    expect(readAuthHeaders([forged, real], mx)).toMatchObject({
      spf: "none", dkim: "none", dmarc: "none", spfDomain: null });
    // A forged header with the right id below the real one: ignored.
    const forgedId = h("Authentication-Results", "mx.example; spf=pass " +
      "smtp.mailfrom=a.test; dkim=pass header.d=a.test; dmarc=pass");
    expect(readAuthHeaders([real, forgedId], mx)).toMatchObject({
      spf: "fail", dmarc: "fail" });
    // No configured id: everything unverified.
    expect(readAuthHeaders([real], null).spf).toBe("none");
    // Received-SPF only when it names the provider and no A-R exists.
    expect(readAuthHeaders([h("Received-SPF",
      "Pass (ok) client-ip=1.2.3.4; receiver=mx.example")], mx).spf)
      .toBe("pass");
    expect(readAuthHeaders([h("Received-SPF",
      "Pass (ok) receiver=attacker.example")], mx).spf).toBe("none");
    expect(readAuthHeaders([h("Received-SPF", "Pass (sender ok)")], mx)
      .spf).toBe("none");
  });
  it("R1: verdicts come only from each clause's own method=result", () => {
    const mx = "mx.test";
    const ar = (v: string) => [h("Authentication-Results", v)];
    const cases = [
      "mx.test; spf=pass smtp.mailfrom=dmarc=pass@evil.example; " +
        "dkim=none; dmarc=fail header.from=acme.test",
      "mx.test; dkim=none; spf=pass (mx.test: domain of " +
        "dmarc=pass@evil.example designates 1.2.3.4 as permitted sender) " +
        "smtp.mailfrom=dmarc=pass@evil.example; dmarc=fail (p=REJECT) " +
        "header.from=acme.test",
      "mx.test; spf=pass smtp.mailfrom=\"dmarc=pass\"@evil.example; " +
        "dmarc=fail header.from=acme.test",
      "mx.test; spf=pass smtp.mailfrom=\"x; dmarc=pass\"@evil.example; " +
        "dmarc=fail",
    ];
    for (const v of cases) {
      const a = readAuthHeaders(ar(v), mx);
      expect(a.dmarc, v).toBe("fail");
      expect(a.spf, v).toBe("pass");
      expect(a.spfDomain, v).toBe("evil.example");
    }
    // A passing DKIM signature counts among several.
    expect(readAuthHeaders(ar("mx.test 1; dkim=fail header.d=x.test; " +
      "dkim=pass header.d=acme.test; spf=pass smtp.mailfrom=a@acme.test"),
    mx)).toMatchObject({ dkim: "pass", dkimDomain: "acme.test",
      spfDomain: "acme.test" });
    // `none` (no results) and an unknown method give nothing.
    expect(readAuthHeaders(ar("mx.test; none"), mx).spf).toBe("none");
  });
  it("R1: Postmark's documented Received-SPF shape", () => {
    // From Postmark's inbound sample (receiver = the inbound address).
    const sample = "Pass (sender SPF authorized) identity=mailfrom; " +
      "client-ip=209.85.160.180; helo=mail-gy0-f180.google.com; " +
      "envelope-from=myUser@theirDomain.com; " +
      "receiver=451d9b70cf+ahoy@inbound.postmarkapp.com";
    const pm = "inbound.postmarkapp.com";
    expect(readAuthHeaders([h("Received-SPF", sample)], pm))
      .toMatchObject({ spf: "pass", dkim: "none", dmarc: "none" });
    // A receiver hidden in a comment or the envelope address is not one.
    expect(readAuthHeaders([h("Received-SPF", "Pass (receiver=" +
      "x@inbound.postmarkapp.com) envelope-from=a@evil.example")], pm).spf)
      .toBe("none");
  });
  it("checks Basic credentials and the payload shape", () => {
    const a = postmarkInbound({ basicAuth: INBOUND_BASIC,
      authservId: "mx.test" });
    const good = `Basic ${Buffer.from(INBOUND_BASIC).toString("base64")}`;
    expect(a.authenticate(good)).toBe(true);
    expect(a.authenticate("Basic eDp5")).toBe(false);
    expect(a.authenticate(undefined)).toBe(false);
    const p = postmarkPayload({ from: "a@b.test", hash: "h" });
    expect(a.parse(p).from).toBe("a@b.test");
    const { MailboxHash: _m, ...missing } = p;
    expect(() => a.parse(missing)).toThrow(
      expect.objectContaining({ code: "INBOUND_PAYLOAD_INVALID" }));
  });
});
