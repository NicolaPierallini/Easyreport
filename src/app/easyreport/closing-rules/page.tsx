// src/app/easyreport/closing-rules/page.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ClosingRuleModel,
  ClosingRuleType,
  closingRuleTypeLabel,
} from "./types";
import {
  fetchClosingRuleModels,
  createClosingRuleModel,
  deleteClosingRuleModel,
} from "./api";

type FilterType = "ALL" | ClosingRuleType;

function formatDateTime(value: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;

  return d.toLocaleString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function ClosingRulesPage() {
  const [models, setModels] = useState<ClosingRuleModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<FilterType>("ALL");

  // stato form "Nuovo modello"
  const [showNewForm, setShowNewForm] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newType, setNewType] =
    useState<ClosingRuleType>("AUTOMATIC_ADJUSTMENTS");
  const [savingNew, setSavingNew] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchClosingRuleModels();
        setModels(data);
      } catch (e) {
        console.error(e);
        setError(
          e instanceof Error
            ? e.message
            : "Errore durante il caricamento dei modelli di closing"
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filteredModels = useMemo(() => {
    if (filterType === "ALL") return models;
    return models.filter((m) => m.type === filterType);
  }, [models, filterType]);

  async function handleCreateNew(e: React.FormEvent) {
    e.preventDefault();
    if (!newCode || !newDescription) return;

    setSavingNew(true);
    setError(null);
    try {
      const created = await createClosingRuleModel({
        code: newCode,
        description: newDescription,
        type: newType,
      });
      // lo inseriamo in testa: Last Modified è quello del server (now)
      setModels((prev) => [created, ...prev]);
      setShowNewForm(false);
      setNewCode("");
      setNewDescription("");
      setNewType("AUTOMATIC_ADJUSTMENTS");
    } catch (e) {
      console.error(e);
      setError(
        e instanceof Error
          ? e.message
          : "Errore durante la creazione del modello di closing"
      );
    } finally {
      setSavingNew(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Vuoi davvero eliminare questo modello di closing?")) return;

    try {
      await deleteClosingRuleModel(id);
      setModels((prev) => prev.filter((m) => m.id !== id));
    } catch (e) {
      console.error(e);
      setError(
        e instanceof Error
          ? e.message
          : "Errore durante l'eliminazione del modello di closing"
      );
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-50">
            Regole di Closing
          </h1>
          <p className="text-sm text-slate-400">
            Gestisci i modelli di closing per allocazioni e aggiustamenti
            automatici.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Filtro per tipo */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as FilterType)}
            className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="ALL">Tutti i tipi</option>
            <option value="AUTOMATIC_ADJUSTMENTS">
              Automatic Adjustments
            </option>
            <option value="ALLOCATION_RULES">Allocation Rules</option>
          </select>

          {/* Pulsante nuovo modello */}
          <button
            type="button"
            onClick={() => setShowNewForm(true)}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-blue-500"
          >
            Nuovo modello
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-500/60 bg-red-950/40 px-3 py-2 text-xs text-red-100">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-md border border-slate-800 bg-slate-950/60 px-4 py-6 text-sm text-slate-300">
          Caricamento modelli di closing...
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/60">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-900/70">
              <tr className="text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Last Modified</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredModels.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-xs text-slate-400"
                  >
                    Nessun modello di closing presente.
                  </td>
                </tr>
              ) : (
                filteredModels.map((model) => (
                  <tr
                    key={model.id}
                    className="border-t border-slate-800 text-xs text-slate-100 hover:bg-slate-900/60"
                  >
                    <td className="px-4 py-2 font-mono text-[11px]">
                      {model.code}
                    </td>
                    <td className="px-4 py-2">{model.description}</td>
                    <td className="px-4 py-2">
                      {closingRuleTypeLabel[model.type]}
                    </td>
                    <td className="px-4 py-2">
                      {formatDateTime(model.lastModified)}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center justify-end gap-3">
                        <Link
                          href={`/easyreport/closing-rules/${model.id}`}
                          className="text-xs font-medium text-blue-400 hover:text-blue-300"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(model.id)}
                          className="text-xs font-medium text-red-400 hover:text-red-300"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Form "Nuovo modello" (overlay semplice) */}
      {showNewForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-950 p-5 shadow-xl">
            <h2 className="mb-3 text-sm font-semibold text-slate-50">
              Nuovo modello di closing
            </h2>
            <form className="space-y-3" onSubmit={handleCreateNew}>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-300">
                  Code
                </label>
                <input
                  type="text"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="CL_ADJ_001"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-300">
                  Description
                </label>
                <input
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="FX Revaluation Adjustments"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-300">
                  Type
                </label>
                <select
                  value={newType}
                  onChange={(e) =>
                    setNewType(e.target.value as ClosingRuleType)
                  }
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="AUTOMATIC_ADJUSTMENTS">
                    Automatic Adjustments
                  </option>
                  <option value="ALLOCATION_RULES">Allocation Rules</option>
                </select>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="rounded-md border border-slate-600 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                  disabled={savingNew}
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-60"
                  disabled={savingNew}
                >
                  {savingNew ? "Salvataggio..." : "Crea modello"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
