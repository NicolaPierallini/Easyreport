// src/app/easyreport/closing-rules/types.ts

export type ClosingRuleType = "AUTOMATIC_ADJUSTMENTS" | "ALLOCATION_RULES";

export const closingRuleTypeLabel: Record<ClosingRuleType, string> = {
  AUTOMATIC_ADJUSTMENTS: "Automatic Adjustments",
  ALLOCATION_RULES: "Allocation Rules",
};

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

export interface ClosingRuleModelCreateInput {
  code: string;
  description: string;
  type: ClosingRuleType;
}

export interface ClosingRuleModelUpdateInput {
  description?: string;
  type?: ClosingRuleType;
}
