import type { Fils } from "@payroll/engine";
import type {
  CostClass,
  ItAsset,
  ItKind,
  ItModel,
  ItSoftware,
  ItStockItem,
  ItSuggestion,
  ItTechnician,
} from "@payroll/demo-data";

/** IT requests: the catalogue, stock seed, team and equipment held. */
export type {
  CostClass,
  ItAsset,
  ItKind,
  ItModel,
  ItSoftware,
  ItStockItem,
  ItSuggestion,
  ItTechnician,
};

export interface ItData {
  kindText: Record<ItKind, string>;
  classText: Record<CostClass, string>;
  kinds: readonly ItKind[];
  models: readonly ItModel[];
  software: readonly ItSoftware[];
  sites: readonly string[];
  siteOfLocation(location: string): string;
  /** The seeded stock (the store adds movements). */
  stock: readonly ItStockItem[];
  team: readonly ItTechnician[];
  /** Equipment people hold at the start. */
  assets: readonly ItAsset[];
  oldAfterYears: number;
  /** A request over a class limit needs the step above it. */
  limits: { A: Fils; B: Fils };
  kindCode: Record<ItKind, string>;
  modelOf(id: string): ItModel | undefined;
  modelNamed(name: string): ItModel | undefined;
  modelsOf(kind: ItKind): ItModel[];
  /** The cost (fils) of the model or licence the choices name. */
  costOf(choices: Partial<Record<string, string>>): bigint;
  classOf(cost: bigint): CostClass;
  suggest(grade: number, held: readonly ItKind[]): ItSuggestion;
  needed(): string[];
}
