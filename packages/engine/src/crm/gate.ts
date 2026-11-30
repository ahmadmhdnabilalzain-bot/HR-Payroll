export type GateResult =
  | { ok: true }
  | {
      ok: false;
      missingAttachments: string[];
      missingFields: string[];
      unknownStage: boolean;
    };

/** Whether a record may enter a stage: required attachments and fields. */
export function stageGate(
  t: {
    stages: readonly {
      id: string;
      requiredAttachments: readonly string[];
      requiredFields: readonly string[];
    }[];
  },
  toStage: string,
  have: {
    attachmentKinds: readonly string[];
    values: Readonly<Record<string, string | number>>;
  },
): GateResult {
  const s = t.stages.find((x) => x.id === toStage);
  if (s === undefined) {
    return {
      ok: false,
      missingAttachments: [],
      missingFields: [],
      unknownStage: true,
    };
  }
  const missingAttachments = s.requiredAttachments.filter(
    (k) => !have.attachmentKinds.includes(k),
  );
  const missingFields = s.requiredFields.filter((k) => {
    const v = have.values[k];
    return v === undefined || v === "";
  });
  if (missingAttachments.length === 0 && missingFields.length === 0) {
    return { ok: true };
  }
  return {
    ok: false,
    missingAttachments: [...missingAttachments],
    missingFields,
    unknownStage: false,
  };
}
