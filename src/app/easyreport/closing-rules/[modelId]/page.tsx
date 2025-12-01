// src/app/easyreport/closing-rules/[modelId]/page.tsx
"use client";

import React from "react";
import { useRouter, useParams } from "next/navigation";

import {
  ClosingRuleModel,
  ClosingRuleType,
  AutomaticAdjustmentRule,
  AllocationRule,
} from "../types";

import { mockClosingRuleModels } from "../mockData";
import { saveClosingRuleModel } from "../api";

import AutomaticAdjustmentsEditor from "../AutomaticAdjustmentsEditor";
import AllocationRulesEditor from "../AllocationRulesEditor";

export default function ClosingRuleModelPage() {
  const router = useRouter();

  // ⭐ Next.js 16 — params must be obtained via useParams() in client components
  const params = useParams<{ modelId: string }>();
  const modelId = params.modelId;

  const isNew = modelId === "new";

  /* ---------------------------------------------
   * Load existing model (from mock for now)
   * ------------------------------------------- */
  const existingModel: ClosingRuleModel | undefined =
    mockClosingRuleModels.find((m) => m.id === modelId);

  /* ---------------------------------------------
   * Local states
   * ------------------------------------------- */
  const [code, setCode] = React.useState(existingModel?.code ?? "");
  const [description, setDescription] = React.useState(
    existingModel?.description ?? ""
  );
  const [type, setType] = React.useState<ClosingRuleType>(
    existingModel?.type ?? "AUTOMATIC_ADJUSTMENTS"
  );

  const [automaticRules, setAutomaticRules] = React.useState<
    AutomaticAdjustmentRule[]
  >(existingModel?.automaticAdjustmentRules ?? []);

  const [allocationRules, setAllocationRules] = React.useState<AllocationRule[]>(
    existingModel?.allocationRules ?? []
  );

  /* ---------------------------------------------
   * Navigation handlers
   * ------------------------------------------- */
  const handleCancel = () => {
    router.push("/easyreport/closing-rules");
  };

  const handleSave = async () => {
    const base: Omit<ClosingRuleModel, "lastModified"> = {
      id: isNew ? `model_${Date.now()}` : existingModel?.id ?? modelId,
      code,
      description,
      type,
      automaticAdjustmentRules:
        type === "AUTOMATIC_ADJUSTMENTS" ? automaticRules : [],
      allocationRules: type === "ALLOCATION_RULES" ? allocationRules : [],
    };

    await saveClosingRuleModel(base);
    router.push("/easyreport/closing-rules");
  };

  const title = isNew
    ? "Nuovo modello di regole di closing"
    : existingModel?.description ?? "Modello di regole di closing";

  /* ---------------------------------------------
   * Render
   * ------------------------------------------- */
  return (
    <div className="flex flex-col gap-6 p-6">
      {/* ---------------------------------------------
       * Header
       * ------------------------------------------- */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">{title}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {isNew
              ? "Definisci un nuovo modello di regole per il processo di closing."
              : "Modifica il modello e le relative regole."}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleCancel}
            className="rounded-lg border border-slate-600 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-800"
          >
            Annulla
          </button>

          <button
            onClick={handleSave}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Salva modello
          </button>
        </div>
      </div>

      {/* ---------------------------------------------
       * Model info
       * ------------------------------------------- */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Informazioni modello
        </h2>

        <div className="grid gap-4 md:grid-cols-3">
          {/* Code */}
          <div className="md:col-span-1">
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-400">
              Codice
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CL_ADJ_001"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
            />
          </div>

          {/* Description */}
          <div className="md:col-span-1">
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-400">
              Descrizione
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="FX Revaluation Adjustments"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
            />
          </div>

          {/* Type */}
          <div className="md:col-span-1">
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-400">
              Tipo
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ClosingRuleType)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
            >
              <option value="AUTOMATIC_ADJUSTMENTS">Automatic Adjustments</option>
              <option value="ALLOCATION_RULES">Allocation Rules</option>
            </select>

            <p className="mt-1 text-xs text-slate-500">
              L’editor sottostante si adatterà in base al tipo selezionato.
            </p>
          </div>
        </div>
      </div>

      {/* ---------------------------------------------
       * Rules Editor (Automatic / Allocation)
       * ------------------------------------------- */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            {type === "AUTOMATIC_ADJUSTMENTS"
              ? "Regole di automatic adjustment"
              : "Allocation rules"}
          </h2>

          <span className="text-[11px] text-slate-500">
            Tipo: {type === "AUTOMATIC_ADJUSTMENTS"
              ? "Automatic Adjustments"
              : "Allocation Rules"}
          </span>
        </div>

        {type === "AUTOMATIC_ADJUSTMENTS" && (
          <AutomaticAdjustmentsEditor
            rules={automaticRules}
            onChange={setAutomaticRules}
          />
        )}

        {type === "ALLOCATION_RULES" && (
          <AllocationRulesEditor
            rules={allocationRules}
            onChange={setAllocationRules}
          />
        )}
      </div>
    </div>
  );
}
