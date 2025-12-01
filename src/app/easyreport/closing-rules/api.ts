// src/app/easyreport/closing-rules/api.ts

import {
  ClosingRuleModel,
  ClosingRuleType,
  AutomaticAdjustmentRule,
  AllocationRule,
} from "./types";
import { mockClosingRuleModels } from "./mockData";

let models: ClosingRuleModel[] = [...mockClosingRuleModels];

export async function fetchClosingRuleModels(): Promise<ClosingRuleModel[]> {
  // simuliamo una chiamata HTTP
  await new Promise((r) => setTimeout(r, 200));
  return models;
}

export async function fetchClosingRuleModelById(
  id: string
): Promise<ClosingRuleModel | null> {
  await new Promise((r) => setTimeout(r, 200));
  return models.find((m) => m.id === id) ?? null;
}

export async function saveClosingRuleModel(
  payload: Omit<ClosingRuleModel, "lastModified">
): Promise<ClosingRuleModel> {
  await new Promise((r) => setTimeout(r, 200));

  const now = new Date().toISOString();
  const existingIndex = models.findIndex((m) => m.id === payload.id);

  if (existingIndex >= 0) {
    const updated: ClosingRuleModel = {
      ...models[existingIndex],
      ...payload,
      lastModified: now,
    };
    models[existingIndex] = updated;
    return updated;
  }

  const newModel: ClosingRuleModel = {
    ...payload,
    lastModified: now,
  };
  models.push(newModel);
  return newModel;
}

export function createEmptyAutomaticRule(
  order: number
): AutomaticAdjustmentRule {
  return {
    id: `adj_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    name: "Nuova regola automatic adjustment",
    description: "",
    order,
    active: true,
    mode: "PERCENTAGE",
    sourceAccount: "",
    sourceScenario: "Actual",
    sourcePeriodOffset: 0,
    value: 0,
    targetAccount: "",
    comment: "",
  };
}

export function createEmptyAllocationRule(order: number): AllocationRule {
  return {
    id: `alloc_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    name: "Nuova allocation rule",
    description: "",
    order,
    active: true,
    source: {
      accounts: [],
      scenario: "Actual",
      periodOffset: 0,
    },
    driver: {
      driverId: "FTE",
    },
    targets: [],
    previewNote: "",
  };
}
