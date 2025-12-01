// src/app/easyreport/model/dimensions-config.ts

export type DimensionKey =
  | "legal-entity"
  | "scenario"
  | "version"
  | "year"
  | "period"
  | "account"
  | "cost-center"
  | "division";

export interface DimensionConfig {
  key: DimensionKey;
  label: string;
  code: string;
  description: string;
  badge?: string;
}

export const DIMENSIONS: DimensionConfig[] = [
  {
    key: "legal-entity",
    label: "Legal Entity",
    code: "LE",
    description:
      "Anagrafica delle entità legali (società, sub-holding, branch) utilizzate per il consolidato e il reporting.",
    badge: "Struttura gruppo",
  },
  {
    key: "scenario",
    label: "Scenario",
    code: "SCN",
    description:
      "Gestione degli scenari di analisi: Actual, Budget, Forecast, Plan, What-if.",
    badge: "Pianificazione",
  },
  {
    key: "version",
    label: "Versione",
    code: "VER",
    description:
      "Versioni di lavoro e approvate per ciascuno scenario (Working, Approved, V1, V2...).",
    badge: "Workflow",
  },
  {
    key: "year",
    label: "Anno",
    code: "YEAR",
    description:
      "Anni fiscali di riferimento per il processo di closing e di pianificazione.",
  },
  {
    key: "period",
    label: "Periodi",
    code: "PER",
    description:
      "Periodi contabili (mesi, periodi di aggiustamento) collegati agli anni fiscali.",
  },
  {
    key: "account",
    label: "Piano dei Conti",
    code: "ACC",
    description:
      "Struttura del piano dei conti con gerarchie e classificazioni per il reporting.",
    badge: "Core",
  },
  {
    key: "cost-center",
    label: "Centri di Costo",
    code: "CC",
    description:
      "Centri di costo e responsabilità, con possibili gerarchie e collegamento a divisioni e legal entity.",
  },
  {
    key: "division",
    label: "Divisioni",
    code: "DIV",
    description:
      "Divisioni, business unit o linee di business per il reporting gestionale.",
  },
];

export function getDimensionConfig(
  key: string
): DimensionConfig | undefined {
  return DIMENSIONS.find((d) => d.key === key);
}
