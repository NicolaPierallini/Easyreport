// --- già esistente ---
export type AdjustmentMode = "PERCENTAGE" | "ABSOLUTE" | "EXPRESSION";

// 🔹 NUOVO: dimensioni gestite nel PoV
export type PovDimensionKey =
  | "LEGAL_ENTITY"
  | "ACCOUNT"
  | "COST_CENTER"
  | "DIVISION";

export type PovSelectionMode = "ALL" | "HIERARCHY" | "LIST";

export interface PovDimensionSelection {
  mode: PovSelectionMode;

  // per HIERARCHY
  hierarchyId?: string;
  nodeIds?: string[];        // 👈 multi-selezione nodi

  // per LIST
  elements?: string[];       // codici elemento
}


export type PovSelection = Partial<
  Record<PovDimensionKey, PovDimensionSelection>
>;

// 🔹 Estendi AutomaticAdjustmentRule aggiungendo il PoV
export interface AutomaticAdjustmentRule extends BaseRule {
  mode: AdjustmentMode;

  // vecchi campi (puoi tenerli per compatibilità, ma li useremo meno):
  sourceAccount: string;
  sourceEntity?: string;
  sourceScenario?: string;
  sourcePeriodOffset?: number;

  value: number | null;
  expression?: string;

  targetAccount: string;
  targetEntity?: string;

  comment?: string;

  // 🔥 nuovo: configurazione del point-of-view
  pov?: PovSelection;
}
