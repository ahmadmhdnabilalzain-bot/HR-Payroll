import type { DemoDocument } from "@payroll/demo-data";
import { demoDocumentPdf } from "../../text-pdf";
import { count, idOf, tokenOf, type SeedCtx, type SeedStep } from "../context";

const TYPE: Record<string, string> = { passport: "passport",
  "residence-visa": "visa", "emirates-id": "emirates-id",
  "labour-card": "labour-card" };

const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64");

async function upload(ctx: SeedCtx, t: string, name: string)
  : Promise<string> {
  const r = await ctx.api.call("fileUpload", t, ctx.company, { body: {
    name, contentBase64: b64(demoDocumentPdf(name)) } });
  return r.id;
}

async function vault(ctx: SeedCtx, d: DemoDocument): Promise<void> {
  const hr = tokenOf(ctx, "hr");
  const r = await ctx.api.call("employeeDocumentCreate", hr, ctx.company,
    { params: { id: idOf(ctx, d.employeeId!) }, body: {
      type: TYPE[d.kind], documentNumber: d.number.value,
      expiryDate: d.expiresOn,
      fileId: await upload(ctx, hr, `${d.id}.pdf`) } });
  ctx.ids.set(d.id, r.id);
  count(ctx, "documents");
}

async function library(ctx: SeedCtx): Promise<void> {
  const hr = tokenOf(ctx, "hr");
  const all = { allStaff: true, departmentIds: [], employeeIds: [],
    roles: [] };
  for (const [title, category, ack] of [
    ["Employee handbook (demo)", "handbook", true],
    ["Leave policy (demo)", "policy", true],
    ["Trade licence copy (demo)", "other", false]] as const) {
    await ctx.api.call("libraryCreate", hr, ctx.company, { body: { title,
      category, fileId: await upload(ctx, hr, `${category}.pdf`),
      requiresAck: ack, audience: all } });
    count(ctx, "library");
  }
}

async function letters(ctx: SeedCtx): Promise<void> {
  const hr = tokenOf(ctx, "hr");
  const list = await ctx.api.call("letterTemplatesList", hr, ctx.company);
  const emp = ctx.logins.employee!.employeeId!;
  for (const kind of ["salary-certificate", "noc"]) {
    const tpl = list.items.find((x: { kind: string; lang: string }) =>
      x.kind === kind && x.lang === "en");
    if (tpl === undefined) {
      ctx.skipped.push(`letters: no built-in ${kind} template`);
      continue;
    }
    await ctx.api.call("letterIssue", hr, ctx.company, { body: {
      templateId: tpl.id, employeeId: idOf(ctx, emp), inputs: {
        "input.addressee": "Demo Bank (fictional)",
        "input.purpose": "Opening an account" } } });
    count(ctx, "letters");
  }
}

/** Vault documents with expiry dates, the library and two letters. */
export const documentsStep: SeedStep = {
  name: "documents", at: "2026-09-02T06:00:00.000Z",
  async run(ctx) {
    for (const d of ctx.demo.documents) {
      if (d.employeeId !== null) await vault(ctx, d);
    }
    await library(ctx);
    await letters(ctx);
  },
};

/** Emiratisation flags per employee (demo inputs) and the settings. */
export const emiratisationStep: SeedStep = {
  name: "emiratisation", at: "2026-09-02T09:00:00.000Z",
  async run(ctx) {
    const hr = tokenOf(ctx, "hr");
    for (const e of ctx.demo.employees) {
      await ctx.api.call("employeeEmiratisationPut", hr, ctx.company,
        { params: { id: idOf(ctx, e.id) }, body: { skilled: e.grade >= 2,
          workPermitValid: true, paidViaWps: e.iban !== null,
          gpssaRegistered: e.workerClass === "uae-national" } });
    }
    await ctx.api.call("emiratisationSettingsPut", tokenOf(ctx, "owner"),
      ctx.company, { body: { sectorInScope: true, overrides: {} } });
  },
};
