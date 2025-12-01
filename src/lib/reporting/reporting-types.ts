// src/lib/reporting/reporting-types.ts

export type TimeViewMode = "YTD" | "MTD";

export type ScenarioRole = "ACTUAL" | "BUDGET"; // per ora semplice

export type PnlReportRequest = {
  fiscalYear: number;
  timeViewMode: TimeViewMode;          // YTD o MTD
  scenarioActualCode: string;          // es. "ACT"
  scenarioBudgetCode?: string;         // se presente -> Actual vs Budget
  versionActualCode?: string;
  versionBudgetCode?: string;
  legalEntityCodes?: string[];
  costCenterCodes?: string[];
  divisionCodes?: string[];
  layoutCode: "ANNUAL" | "MONTHLY";    // per ora solo questi 2
  // in futuro: filtri su gerarchie come lista di node_id
};

export type ReportColumn = {
  id: string;          // es. "ACT_YTD", "BUD_YTD", "VAR_ABS", ...
  label: string;       // etichetta colonna
  isVariance?: boolean;
  isPercent?: boolean;
};

export type ReportRow = {
  rowCode: string;
  label: string;
  level: number;
  isSubtotal: boolean;
};

export type ReportCell = {
  rowCode: string;
  columnId: string;
  periodNumber?: number;     // 1..12 per layout mensile
  value: number | null;
};

export type PnlReportResponse = {
  rows: ReportRow[];
  columns: ReportColumn[];
  periods?: { number: number; label: string }[]; // 1..12
  data: ReportCell[];
};
