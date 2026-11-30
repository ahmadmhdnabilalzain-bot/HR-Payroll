import { describe, expect, it } from "vitest";
import {
  bareAddress,
  sameVettedAddress,
  vetHost,
  type ResolveHost,
} from "../src/webhooks/dns-guard";

const answer = (...addrs: string[]): ResolveHost => async () => addrs;
const HOST = "hooks.example.test";

describe("vetHost", () => {
  it("returns the first public address as the one to connect to", async () => {
    const v = await vetHost(HOST, answer("93.184.216.34", "2606:4700::1111"));
    expect(v).toEqual({ ok: true, address: "93.184.216.34",
      addresses: ["93.184.216.34", "2606:4700::1111"], family: 4 });
  });
  it("reports an IPv6 family", async () => {
    const v = await vetHost(HOST, answer("2606:4700::1111"));
    expect(v.ok && v.family).toBe(6);
  });
  it("refuses private, loopback, link-local and metadata answers", async () => {
    for (const ip of ["10.0.0.5", "127.0.0.1", "169.254.169.254",
      "192.168.1.1", "172.16.0.1", "100.64.0.1", "::1", "fe80::1", "fd00::1",
      "::ffff:127.0.0.1", "::ffff:a9fe:a9fe", "64:ff9b::a9fe:a9fe"]) {
      expect(await vetHost(HOST, answer(ip)), ip)
        .toEqual({ ok: false, code: "HOST_NOT_PUBLIC" });
    }
  });
  it("refuses a name when any one of its answers is private", async () => {
    const v = await vetHost(HOST, answer("93.184.216.34", "10.0.0.5"));
    expect(v).toEqual({ ok: false, code: "HOST_NOT_PUBLIC" });
  });
  it("refuses an empty answer and answers that are not plain IPs", async () => {
    expect(await vetHost(HOST, answer())).toEqual(
      { ok: false, code: "HOST_NOT_PUBLIC" });
    for (const odd of ["0x7f.0.0.1", "2130706433", "fe80::1%eth0", "",
      "localhost"]) {
      expect(await vetHost(HOST, answer("93.184.216.34", odd)), odd)
        .toEqual({ ok: false, code: "HOST_NOT_PUBLIC" });
    }
  });
  it("vets an address given as the host without asking DNS", async () => {
    const never: ResolveHost = async () => { throw new Error("no"); };
    expect((await vetHost("93.184.216.34", never)).ok).toBe(true);
    expect(await vetHost("[::1]", never)).toEqual(
      { ok: false, code: "HOST_NOT_PUBLIC" });
  });
  it("treats a failing or slow resolver as a refusal", async () => {
    const boom: ResolveHost = async () => { throw new Error("servfail"); };
    expect(await vetHost(HOST, boom)).toEqual({ ok: false, code: "NETWORK" });
    const slow: ResolveHost = () => new Promise(() => undefined);
    expect(await vetHost(HOST, slow, 20)).toEqual(
      { ok: false, code: "TIMEOUT" });
  });
  it("does not trust a second answer, the vetted one is used", async () => {
    let calls = 0;
    const flip: ResolveHost = async () =>
      (calls++ === 0 ? ["93.184.216.34"] : ["127.0.0.1"]);
    const v = await vetHost(HOST, flip);
    expect(v.ok && v.address).toBe("93.184.216.34");
    expect(calls).toBe(1);
    expect(sameVettedAddress(v, "127.0.0.1")).toBe(false);
    expect(sameVettedAddress(v, "93.184.216.34")).toBe(true);
  });
});

describe("bareAddress", () => {
  it("strips brackets and case, and refuses text that is not an IP", () => {
    expect(bareAddress("[2606:4700::1111]")).toBe("2606:4700::1111");
    expect(bareAddress(" 2606:4700::ABCD ")).toBe("2606:4700::abcd");
    expect(bareAddress("example.test")).toBeNull();
  });
});
