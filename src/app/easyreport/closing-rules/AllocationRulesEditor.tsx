// src/app/easyreport/closing-rules/AllocationRulesEditor.tsx
"use client";

import React from "react";
import { AllocationRule, AllocationTarget } from "./types";
import { createEmptyAllocationRule } from "./api";

type Props = {
  rules: AllocationRule[];
  onChange: (rules: AllocationRule[]) => void;
};

export default function AllocationRulesEditor({ rules, onChange }: Props) {
  const sorted = [...rules].sort((a, b) => a.order - b.order);

  const updateRule = (id: string, patch: Partial<AllocationRule>) => {
    onChange(rules.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const updateTargets = (id: string, targets: AllocationTarget[]) => {
    onChange(
      rules.map((r) => (r.id === id ? { ...r, targets } : r))
    );
  };

  const addRule = () => {
    const nextOrder = rules.length ? Math.max(...rules.map((r) => r.order)) + 1 : 1;
    onChange([...rules, createEmptyAllocationRule(nextOrder)]);
  };

  const removeRule = (id: string) => {
    onChange(rules.filter((r) => r.id !== id));
  };

  const moveRule = (id: string, direction: "up" | "down") => {
    const idx = sorted.findIndex((r) => r.id === id);
    if (idx < 0) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const copy = [...sorted];
    const tmp = copy[idx].order;
    copy[idx].order = copy[targetIdx].order;
    copy[targetIdx].order = tmp;
    onChange(copy);
  };

  return (
    <div className="space-y-3">
      {sorted.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-700 bg-slate-900/60 p-3 text-xs text-slate-400">
          Nessuna allocation rule definita. Aggiungi la prima regola.
        </div>
      )}

      {sorted.map((rule, index) => (
        <AllocationRuleCard
          key={rule.id}
          rule={rule}
          index={index}
          onChange={(patch) => updateRule(rule.id, patch)}
          onTargetsChange={(targets) => updateTargets(rule.id, targets)}
          onMove={moveRule}
          onRemove={removeRule}
        />
      ))}

      <button
        type="button"
        onClick={addRule}
        className="mt-1 rounded-xl border border-dashed border-slate-600 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-slate-900"
      >
        + Aggiungi allocation rule
      </button>
    </div>
  );
}

type CardProps = {
  rule: AllocationRule;
  index: number;
  onChange: (patch: Partial<AllocationRule>) => void;
  onTargetsChange: (targets: AllocationTarget[]) => void;
  onMove: (id: string, dir: "up" | "down") => void;
  onRemove: (id: string) => void;
};

function AllocationRuleCard({
  rule,
  index,
  onChange,
  onTargetsChange,
  onMove,
  onRemove,
}: CardProps) {
  const addTarget = () => {
    const newTarget: AllocationTarget = {
      id: `t_${Date.now()}_${Math.random().toString(16).slice(2)}`,
      targetEntity: "",
      targetAccount: "",
      weight: 0,
    };
    onTargetsChange([...(rule.targets ?? []), newTarget]);
  };

  const updateTarget = (id: string, patch: Partial<AllocationTarget>) => {
    onTargetsChange(
      (rule.targets ?? []).map((t) => (t.id === id ? { ...t, ...patch } : t))
    );
  };

  const removeTarget = (id: string) => {
    onTargetsChange((rule.targets ?? []).filter((t) => t.id !== id));
  };

  const totalWeight = (rule.targets ?? []).reduce(
    (sum, t) => sum + (t.weight || 0),
    0
  );

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
              Allocation {index + 1}
            </span>
            <input
              type="text"
              value={rule.name}
              onChange={(e) => onChange({ name: e.target.value })}
              className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100"
              placeholder="Nome allocation rule"
            />
          </div>
          <textarea
            value={rule.description ?? ""}
            onChange={(e) => onChange({ description: e.target.value })}
            className="mt-2 w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
            rows={2}
            placeholder="Descrizione funzionale (es. allocazione costi HR su base FTE)"
          />
        </div>
        <div className="flex flex-col items-end gap-2">
          <label className="flex items-center gap-1 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={rule.active}
              onChange={(e) => onChange({ active: e.target.checked })}
              className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900"
            />
            Attiva
          </label>

          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onMove(rule.id, "up")}
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => onMove(rule.id, "down")}
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => onRemove(rule.id)}
              className="rounded-md border border-rose-700/60 bg-rose-900/20 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-900/40"
            >
              Elimina
            </button>
          </div>
        </div>
      </div>

      {/* Source */}
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
          Sorgente
        </p>
        <div className="grid gap-2 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Account sorgente (lista)
            </label>
            <input
              type="text"
              value={rule.source.accounts.join(", ")}
              onChange={(e) =>
                onChange({
                  source: {
                    ...rule.source,
                    accounts: e.target.value
                      .split(",")
                      .map((x) => x.trim())
                      .filter(Boolean),
                  },
                })
              }
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
              placeholder="es. 700000, 701000, 702000"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Scenario
            </label>
            <input
              type="text"
              value={rule.source.scenario ?? ""}
              onChange={(e) =>
                onChange({
                  source: { ...rule.source, scenario: e.target.value },
                })
              }
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
              placeholder="Actual / Budget"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Offset periodo
            </label>
            <input
              type="number"
              value={rule.source.periodOffset ?? 0}
              onChange={(e) =>
                onChange({
                  source: {
                    ...rule.source,
                    periodOffset: Number(e.target.value || 0),
                  },
                })
              }
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
              placeholder="0 = periodo corrente"
            />
          </div>
        </div>
      </div>

      {/* Driver */}
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
          Driver di allocazione
        </p>
        <div className="grid gap-2 md:grid-cols-[2fr_1fr]">
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Driver
            </label>
            <input
              type="text"
              value={rule.driver.driverId}
              onChange={(e) =>
                onChange({
                  driver: { ...rule.driver, driverId: e.target.value },
                })
              }
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
              placeholder="es. FTE, REVENUE_SHARE"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Versione driver
            </label>
            <input
              type="text"
              value={rule.driver.version ?? ""}
              onChange={(e) =>
                onChange({
                  driver: { ...rule.driver, version: e.target.value },
                })
              }
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
              placeholder="es. 2025_Q1"
            />
          </div>
        </div>
      </div>

      {/* Targets */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            Target
          </p>
          <span className="text-[11px] text-slate-400">
            Somma pesi:{" "}
            <span
              className={
                totalWeight === 100 ? "text-emerald-300" : "text-amber-300"
              }
            >
              {totalWeight}%
            </span>
          </span>
        </div>

        {(rule.targets ?? []).length === 0 && (
          <div className="rounded-md border border-dashed border-slate-700 bg-slate-900/60 p-2 text-[11px] text-slate-400">
            Nessun target definito. Aggiungi almeno un target di allocazione.
          </div>
        )}

        <div className="space-y-2">
          {(rule.targets ?? []).map((t) => (
            <div
              key={t.id}
              className="grid items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 p-2 md:grid-cols-[2fr_2fr_1fr_auto]"
            >
              <input
                type="text"
                value={t.targetEntity}
                onChange={(e) =>
                  updateTarget(t.id, { targetEntity: e.target.value })
                }
                className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                placeholder="Entità target"
              />
              <input
                type="text"
                value={t.targetAccount ?? ""}
                onChange={(e) =>
                  updateTarget(t.id, { targetAccount: e.target.value })
                }
                className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                placeholder="Account target (opzionale)"
              />
              <input
                type="number"
                value={t.weight}
                onChange={(e) =>
                  updateTarget(t.id, { weight: Number(e.target.value || 0) })
                }
                className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                placeholder="%"
              />
              <button
                type="button"
                onClick={() => removeTarget(t.id)}
                className="rounded-md border border-rose-700/60 bg-rose-900/20 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-900/40"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addTarget}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-100 hover:bg-slate-800"
        >
          + Aggiungi target
        </button>
      </div>
    </div>
  );
}
