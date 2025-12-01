"use client";

import React, { useMemo, useState } from "react";

type CostCenterLite = {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
};

type Props = {
  usedCodes: string[];
  costCenters: CostCenterLite[];
};

export default function CostCenterHierarchyCatalog({
  usedCodes,
  costCenters,
}: Props) {
  const [search, setSearch] = useState("");

  const usedSet = useMemo(() => new Set(usedCodes), [usedCodes]);

  const filtered = useMemo(
    () =>
      costCenters
        .filter((cc) => cc.is_active)
        .filter((cc) => !usedSet.has(cc.code))
        .filter((cc) => {
          const target = `${cc.code} ${cc.name}`.toLowerCase();
          return target.includes(search.toLowerCase());
        })
        .slice(0, 100),
    [costCenters, search, usedSet]
  );

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-xs">
      <div className="mb-2 font-semibold text-slate-200">
        Centri di costo
      </div>
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Cerca centro di costo..."
        className="mb-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500"
      />
      <div className="mb-1 text-[10px] text-slate-500">
        Trascina un centro di costo e rilascialo sulla gerarchia per aggiungerlo.
      </div>
      <div className="max-h-64 space-y-1 overflow-auto">
        {filtered.map((cc) => (
          <div
            key={cc.id}
            draggable
            onDragStart={(e) => {
              // Usare lo stesso MIME type usato per i conti,
              // così HierarchyTree lo intercetta correttamente.
              e.dataTransfer.setData("application/x-account", cc.code);
              e.dataTransfer.effectAllowed = "copyMove";
            }}
            className="flex cursor-grab items-center gap-2 rounded-lg px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800 active:cursor-grabbing"
            title={`Trascina per aggiungere ${cc.code} alla gerarchia`}
          >
            <span className="font-mono text-[10px] text-slate-400">
              {cc.code}
            </span>
            <span className="truncate">{cc.name}</span>
          </div>

        ))}

        {filtered.length === 0 && (
          <div className="py-2 text-[10px] text-slate-500">
            Nessun centro di costo disponibile per l&apos;abbinamento.
          </div>
        )}
      </div>
    </div>
  );
}
