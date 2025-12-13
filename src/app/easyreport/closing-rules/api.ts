// src/app/easyreport/closing-rules/api.ts

import {
  ClosingRuleModel,
  ClosingRuleModelCreateInput,
  ClosingRuleModelUpdateInput,
  AutomaticAdjustmentRule,
  AllocationRule,
  ClosingRuleType,
} from "./types";

/* ============================================================================
 * Helper generico per gestire le response fetch lato client
 * ========================================================================== */

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = "Errore sconosciuto";
    try {
      const body = await res.json();
      message = body.error || body.details || message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

// --- TIPI E API PER GERARCHIE DIMENSIONALI (PoV) --------------------

export type DimensionTypeFilter =
  | "ACCOUNT"
  | "LEGAL_ENTITY"
  | "COST_CENTER"
  | "DIVISION";

export interface DimensionHierarchyDto {
  id: string;
  name: string;
  description?: string | null;
  dimension_type: DimensionTypeFilter | string;
  is_default: boolean;
}

export interface DimensionHierarchyNodeDto {
  hierarchy_id: string;
  node_id: string;
  parent_node_id: string | null;
  code: string;
  name: string;
  node_type: string;
}

export async function fetchDimensionHierarchies(
  dimensionType: DimensionTypeFilter
): Promise<DimensionHierarchyDto[]> {
  const res = await fetch(
    `/api/dimension-hierarchies?dimensionType=${encodeURIComponent(
      dimensionType
    )}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    }
  );

  return handleResponse<DimensionHierarchyDto[]>(res);
}

export async function fetchDimensionHierarchyNodes(
  hierarchyId: string
): Promise<DimensionHierarchyNodeDto[]> {
  const res = await fetch(
    `/api/dimension-hierarchies/${encodeURIComponent(hierarchyId)}/nodes`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    }
  );

  return handleResponse<DimensionHierarchyNodeDto[]>(res);
}


/* ============================================================================
 * API anagrafica modelli (closing_models)
 * ========================================================================== */

export async function fetchClosingRuleModels(): Promise<ClosingRuleModel[]> {
  const res = await fetch("/api/closing-models", {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  return handleResponse<ClosingRuleModel[]>(res);
}

export async function createClosingRuleModel(
  input: ClosingRuleModelCreateInput
): Promise<ClosingRuleModel> {
  const res = await fetch("/api/closing-models", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return handleResponse<ClosingRuleModel>(res);
}

export async function updateClosingRuleModel(
  id: string,
  input: ClosingRuleModelUpdateInput
): Promise<ClosingRuleModel> {
  const res = await fetch(`/api/closing-models/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return handleResponse<ClosingRuleModel>(res);
}

export async function deleteClosingRuleModel(id: string): Promise<void> {
  const res = await fetch(`/api/closing-models/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    let message = "Errore sconosciuto";
    try {
      const body = await res.json();
      message = body.error || body.details || message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
}

/**
 * Helper legacy: salva un modello (solo header) decidendo se creare o aggiornare.
 * Nota: non gestisce le regole di dettaglio, che salviamo con API dedicate.
 */
export async function saveClosingRuleModel(
  base: Omit<ClosingRuleModel, "lastModified">
): Promise<ClosingRuleModel> {
  if (!base.id || base.id === "new") {
    return createClosingRuleModel({
      code: base.code,
      description: base.description,
      type: base.type,
    });
  }

  return updateClosingRuleModel(base.id, {
    description: base.description,
    type: base.type,
  });
}

/* ============================================================================
 * API regole Automatic Adjustment
 * ========================================================================== */

export async function fetchAutomaticAdjustmentRules(
  modelId: string
): Promise<AutomaticAdjustmentRule[]> {
  const res = await fetch(
    `/api/closing-models/${encodeURIComponent(modelId)}/automatic-rules`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    }
  );
  return handleResponse<AutomaticAdjustmentRule[]>(res);
}

// --- TIPI PER LE GERARCHIE / NODI USATI NEL POV ----------------------

export type DimensionTypeFilter =
  | "ACCOUNT"
  | "LEGAL_ENTITY"
  | "COST_CENTER"
  | "DIVISION";

export interface DimensionHierarchyDto {
  id: string;
  name: string;
  description?: string | null;
  dimension_type: DimensionTypeFilter;
  is_default: boolean;
}

export interface DimensionHierarchyNodeDto {
  hierarchy_id: string;
  node_id: string;
  parent_node_id: string | null;
  code: string;
  name: string;
  node_type: string;
}

// --- CHIAMATE ALLE API ESISTENTI -------------------------------------


export async function saveAutomaticAdjustmentRules(
  modelId: string,
  rules: AutomaticAdjustmentRule[]
): Promise<AutomaticAdjustmentRule[]> {
  const res = await fetch(
    `/api/closing-models/${encodeURIComponent(modelId)}/automatic-rules`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(rules),
    }
  );
  return handleResponse<AutomaticAdjustmentRule[]>(res);
}

/* ============================================================================
 * Helper per gli editor (Allocation & Automatic Adjustments)
 * ========================================================================== */

export function createEmptyAutomaticRule(
  order: number
): AutomaticAdjustmentRule {
  return {
    id: crypto.randomUUID(),
    name: "Nuova regola automatic adjustment",
    description: "",
    order,
    active: true,
    mode: "ABSOLUTE",
    sourceAccount: "",
    sourceEntity: "",
    sourceScenario: "Actual",
    sourcePeriodOffset: 0,
    value: 0,
    expression: "",
    targetAccount: "",
    targetEntity: "",
    comment: "",
    pov: {} as any,
    treatmentType: "IMPOSE_BUDGET",
    subsystemCode: null,
  };
}

export function createEmptyAllocationRule(order: number): AllocationRule {
  return {
    id: crypto.randomUUID(),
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
