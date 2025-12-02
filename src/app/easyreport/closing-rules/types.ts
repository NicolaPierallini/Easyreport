// src/app/easyreport/closing-rules/types.ts

// 🔄 Re-export di tutti i tipi già esistenti nel vecchio file type.ts
// (AutomaticAdjustmentRule, AllocationRule, Pov*, ecc.)
export * from "./type";

// 🔹 Tipo enum per i modelli di closing (anagrafica)
export type ClosingRuleType = "AUTOMATIC_ADJUSTMENTS" | "ALLOCATION_RULES";

export const closingRuleTypeLabel: Record<ClosingRuleType, string> = {
  AUTOMATIC_ADJUSTMENTS: "Automatic Adjustments",
  ALLOCATION_RULES: "Allocation Rules",
};

// 🔹 Modello usato in UI per l’anagrafica (lista + dettaglio header)
export interface ClosingRuleModel {
  id: string;
  code: string;
  description: string;
  type: ClosingRuleType;
  /**
   * ISO string (es. "2025-11-20T10:30:00.000Z")
   */
  lastModified: string;
}

// 🔹 Input per creazione su Supabase
export interface ClosingRuleModelCreateInput {
  code: string;
  description: string;
  type: ClosingRuleType;
}

// 🔹 Input per update su Supabase
export interface ClosingRuleModelUpdateInput {
  description?: string;
  type?: ClosingRuleType;
  // se in futuro vuoi, puoi aggiungere anche code?: string;
}
