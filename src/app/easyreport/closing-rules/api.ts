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

/* ============================================================================
 * CRUD per l'anagrafica dei modelli di closing (tabella closing_models)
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
  const res = await fetch(`/api/closing-models/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return handleResponse<ClosingRuleModel>(res);
}

export async function deleteClosingRuleModel(id: string): Promise<void> {
  const res = await fetch(`/api/closing-models/${id}`, {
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

/* ============================================================================
 * Salvataggio modello (usato da [modelId]/page.tsx)
 *
 * Per ora:
 *  - Nuovo modello -> insert su Supabase
 *  - Modello esistente -> update anagrafica su Supabase
 *  - Le regole (automatic / allocation) restano solo in memoria
 * ========================================================================== */

type ClosingRuleModelBase = {
  id: string;
  code: string;
  description: string;
  type: ClosingRuleType;
  automaticAdjustmentRules: AutomaticAdjustmentRule[];
  allocationRules: AllocationRule[];
};

export async function saveClosingRuleModel(
  base: ClosingRuleModelBase
): Promise<void> {
  // Heuristica: quando è "new", [modelId]/page.tsx genera id tipo "model_123..."
  const isNew = base.id.startsWith("model_");

  if (isNew) {
    // 🔹 Creazione nuovo modello
    await createClosingRuleModel({
      code: base.code,
      description: base.description,
      type: base.type,
    });
  } else {
    // 🔹 Update modello esistente (solo anagrafica per ora)
    await updateClosingRuleModel(base.id, {
      description: base.description,
      type: base.type,
      // se vuoi aggiornare anche il code, aggiungi code qui e lato API server
      // code: base.code,
    });
  }

  // NOTE:
  // automaticAdjustmentRules e allocationRules li useremo
  // quando collegheremo le tabelle di dettaglio su Supabase.
}

/* ============================================================================
 * Helper per gli editor (Allocation & Automatic Adjustments)
 * Per ora lavorano solo in memoria, non toccano Supabase.
 * ========================================================================== */

// 🔹 usato da AllocationRulesEditor.tsx
export function createEmptyAllocationRule(order: number): AllocationRule {
  return {
    id: `alloc_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    name: "",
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
  } as AllocationRule;
}

// 🔹 usato da AutomaticAdjustmentsEditor.tsx
export function createEmptyAutomaticRule(
  order: number
): AutomaticAdjustmentRule {
  return {
    id: `auto_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    name: "",
    order,
    mode: "ABSOLUTE",
    sourceAccount: "",
    sourceEntity: "",
    sourceScenario: "",
    sourcePeriodOffset: 0,
    value: 0,
    expression: "",
    targetAccount: "",
    targetEntity: "",
    comment: "",
    pov: {} as any,
  } as AutomaticAdjustmentRule;
}
