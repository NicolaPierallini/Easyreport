// src/app/easyreport/closing-rules/[modelId]/page.tsx
"use client";

import React from "react";
import { useRouter, useParams } from "next/navigation";

import {
  ClosingRuleModel,
  ClosingRuleType,
  AutomaticAdjustmentRule,
  AllocationRule,
  closingRuleTypeLabel,
} from "../types";

import {
  fetchClosingRuleModels,
  updateClosingRuleModel,
  fetchAutomaticAdjustmentRules,
  saveAutomaticAdjustmentRules,
} from "../api";

import AutomaticAdjustmentsEditor from "../AutomaticAdjustmentsEditor";
import AllocationRulesEditor from "../AllocationRulesEditor";

export default function ClosingRuleModelPage() {
  const router = useRouter();
  const params = useParams<{ modelId: string }>();
  const modelId = params.modelId;

  const [model, setModel] = React.useState<ClosingRuleModel | null>(null);

  const [code, setCode] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [type, setType] = React.useState<ClosingRuleType>(
    "AUTOMATIC_ADJUSTMENTS"
  );

  const [automaticRules, setAutomaticRules] = React.useState<
    AutomaticAdjustmentRule[]
  >([]);

  const [allocationRules, setAllocationRules] = React.useState<AllocationRule[]>(
    []
  );

  const [loading, setLoading] = React.useState(true);
  const [loadingRules, setLoadingRules] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  /* ---------------------------------------------
   * Load modello + regole dal backend
   * ------------------------------------------- */
  React.useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setError(null);

        const allModels = await fetchClosingRuleModels();
        const current = allModels.find((m) => m.id === modelId);

        if (!current) {
          if (!cancelled) {
            setError("Modello di closing non trovato");
          }
          return;
        }

        if (cancelled) return;

        setModel(current);
        setCode(current.code);
        setDescription(current.description);
        setType(current.type);

        if (current.type === "AUTOMATIC_ADJUSTMENTS") {
          setLoadingRules(true);
          const rules = await fetchAutomaticAdjustmentRules(modelId);
          if (!cancelled) {
            setAutomaticRules(rules);
          }
        } else {
          setAutomaticRules([]);
          // AllocationRules: ci penseremo quando agganciamo anche quelle a Supabase
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) {
          setError(
            e instanceof Error
              ? e.message
              : "Errore durante il caricamento del modello di closing"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setLoadingRules(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [modelId]);

  /* ---------------------------------------------
   * Navigation handlers
   * ------------------------------------------- */
  const handleCancel = () => {
    router.push("/easyreport/closing-rules");
  };

  const handleSave = async () => {
    if (!model) return;

    setSaving(true);
    setError(null);

    try {
      // 1) aggiorno intestazione modello
      const updatedModel = await updateClosingRuleModel(model.id, {
        description,
        type,
        // se vuoi aggiornare anche il codice:
        // code,
      });

      setModel(updatedModel);

      // 2) salvo regole automatiche se il modello è di quel tipo
      if (type === "AUTOMATIC_ADJUSTMENTS") {
        const savedRules = await saveAutomaticAdjustmentRules(
          model.id,
          automaticRules
        );
        setAutomaticRules(savedRules);
      }

      // TODO: quando collegheremo le allocation rules, salveremo anche quelle

      router.push("/easyreport/closing-rules");
    } catch (e) {
      console.error(e);
      setError(
        e instanceof Error
          ? e.message
          : "Errore durante il salvataggio del modello di closing"
      );
    } finally {
      setSaving(false);
    }
  };

  const title = model
    ? model.description || model.code
    : "Modello di regole di closing";

  /* ---------------------------------------------
   * Render
   * ------------------------------------------- */

  if (loading && !model) {
    return (
      <div className="p-6 text-sm text-slate-300">
        Caricamento modello di closing...
      </div>
    );
  }

  if (!model && error) {
    return (
      <div className="p-6 text-sm text-red-300">
        Errore: {error}
      </div>
    );
  }

  if (!model) {
    return (
      <div className="p-6 text-sm text-slate-300">
        Modello non trovato.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">{title}</h1>
          <p className="mt-1 text-sm text-slate-400">
            Modifica il modello e le relative regole di closing.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Tipo modello: {closingRuleTypeLabel[model.type]}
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
            disabled={saving}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {saving ? "Salvataggio..." : "Salva modello"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-500/60 bg-red-950/40 px-3 py-2 text-xs text-red-100">
          {error}
        </div>
      )}

      {/* Informazioni modello */}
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
              disabled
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
              onChange={(e) =>
                setType(e.target.value as ClosingRuleType)
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
            >
              <option value="AUTOMATIC_ADJUSTMENTS">
                Automatic Adjustments
              </option>
              <option value="ALLOCATION_RULES">Allocation Rules</option>
            </select>

            <p className="mt-1 text-xs text-slate-500">
              L’editor sottostante si adatterà in base al tipo selezionato.
            </p>
          </div>
        </div>
      </div>

      {/* Editor regole */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            {type === "AUTOMATIC_ADJUSTMENTS"
              ? "Regole di automatic adjustment"
              : "Allocation rules"}
          </h2>

          <span className="text-[11px] text-slate-500">
            Tipo:{" "}
            {type === "AUTOMATIC_ADJUSTMENTS"
              ? "Automatic Adjustments"
              : "Allocation Rules"}
          </span>
        </div>

        {type === "AUTOMATIC_ADJUSTMENTS" && (
          <>
            {loadingRules ? (
              <div className="text-xs text-slate-400">
                Caricamento regole automatiche...
              </div>
            ) : (
              <AutomaticAdjustmentsEditor
                rules={automaticRules}
                onChange={setAutomaticRules}
              />
            )}
          </>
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
