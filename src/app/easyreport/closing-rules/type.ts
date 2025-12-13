// src/app/easyreport/closing-rules/type.ts

// --- Già esistente / base ---------------------------------------------
export type AdjustmentMode = "PERCENTAGE" | "ABSOLUTE" | "EXPRESSION";

// 🔹 Tipo trattamento "di business" della regola
export type TreatmentType = "IMPOSE_FROM_SUBSYSTEM" | "IMPOSE_BUDGET";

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
  hierarchyId?: string; // id o codice gerarchia (dimension_hierarchies)
  nodeIds?: string[];   // id nodi della gerarchia

  // per LIST
  elements?: string[];  // codici elementi (legal_entities.code, account code, etc.)
}

export type PovSelection = Partial<
  Record<PovDimensionKey, PovDimensionSelection>
>;

// ---------------------------------------------------------------------
// Regole di tipo "Automatic Adjustment"
// ---------------------------------------------------------------------

export interface AutomaticAdjustmentRule {
  id: string;

  // meta
  name: string;
  description: string;
  order: number;
  active: boolean;

  // "tipo trattamento" numerico (già presente in UI come ABS/PERC/EXPR)
  mode: AdjustmentMode;

  // sorgente (se/quando servirà nel motore)
  sourceAccount: string;
  sourceEntity?: string;
  sourceScenario?: string;
  sourcePeriodOffset?: number;

  // valore / formula
  value: number | null;
  expression?: string;

  // destinazione
  targetAccount: string;
  targetEntity?: string;

  comment?: string;

  // Point of View (Dati da trattare)
  pov?: PovSelection;

  // 🔥 nuovo: tipo trattamento logico (Imponi da Sottosistema / Imponi Budget)
  treatmentType: TreatmentType;

  // 🔥 nuovo: sottosistema (se treatmentType = "IMPOSE_FROM_SUBSYSTEM")
  subsystemCode?: string | null;
}

// ---------------------------------------------------------------------
// Allocation Rules (per coerenza con AllocationRulesEditor)
// ---------------------------------------------------------------------

export interface AllocationTarget {
  id: string;

  // coordinate di destinazione (minimo indispensabile per l'editor)
  account?: string;
  entity?: string;
  costCenter?: string;
  division?: string;

  // peso / percentuale
  weight?: number;

  // label opzionale
  label?: string;
}

export interface AllocationRuleSource {
  accounts: string[];   // codici conti sorgente
  scenario: string;     // es. "Actual"
  periodOffset: number; // es. 0 = periodo corrente
}

export interface AllocationRuleDriver {
  driverId: string;     // es. "FTE", "REVENUE"
}

export interface AllocationRule {
  id: string;
  name: string;
  description: string;
  order: number;
  active: boolean;

  source: AllocationRuleSource;
  driver: AllocationRuleDriver;

  targets: AllocationTarget[];

  previewNote?: string;
}
