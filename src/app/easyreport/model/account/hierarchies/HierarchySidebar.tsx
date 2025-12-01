"use client";

import React from "react";
import { AccountHierarchy } from "./types";

type HierarchyStats = {
  nodeCount: number;
  unboundAccountCount: number;
};

type Props = {
  hierarchies: AccountHierarchy[];
  selectedId: string;
  onSelect: (id: string) => void;
  stats: Record<string, HierarchyStats | undefined>;
  onCreate: () => void;
};

export default function HierarchySidebar({
  hierarchies,
  selectedId,
  onSelect,
  stats,
  onCreate,
}: Props) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-200">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Gerarchie
          </div>
          <div className="text-[10px] text-slate-500">
            Seleziona una gerarchia o creane una nuova.
          </div>
        </div>
        <button
          type="button"
          onClick={onCreate}
          className="rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-50 hover:bg-slate-700"
        >
          Nuova
        </button>
      </div>

      <div className="flex-1 space-y-2 overflow-auto">
        {hierarchies.map((h) => {
          const stat = stats[h.id];
          const selected = h.id === selectedId;

          const nodeCount = stat?.nodeCount ?? 0;
          const unboundCount = stat?.unboundAccountCount ?? 0;

          return (
            <button
              key={h.id}
              type="button"
              onClick={() => onSelect(h.id)}
              className={`w-full rounded-xl border px-2 py-2 text-left text-[11px] transition ${
                selected
                  ? "border-indigo-500 bg-indigo-500/10"
                  : "border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/70"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="truncate">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-semibold text-slate-100">
                      {h.name}
                    </span>
                    {h.isDefault && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-300">
                        Default
                      </span>
                    )}
                  </div>
                  {h.description && (
                    <div className="mt-0.5 truncate text-[10px] text-slate-400">
                      {h.description}
                    </div>
                  )}
                  <div className="mt-1 text-[9px] uppercase tracking-wide text-slate-500">
                    {h.type}
                  </div>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                <div>
                  Nodi:&nbsp;
                  <span className="font-semibold text-slate-200">
                    {nodeCount}
                  </span>
                </div>
                <div>
                  Conti di movimento non abbinati:&nbsp;
                  <span className="font-semibold text-rose-300">
                    {unboundCount}
                  </span>
                </div>
              </div>
            </button>
          );
        })}

        {hierarchies.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-700 bg-slate-900/40 px-2 py-3 text-[11px] text-slate-400">
            Nessuna gerarchia definita. Usa il pulsante{" "}
            <span className="font-semibold text-slate-200">Nuova</span> per
            crearne una.
          </div>
        )}
      </div>
    </div>
  );
}
