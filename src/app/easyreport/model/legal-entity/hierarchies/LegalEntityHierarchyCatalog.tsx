"use client";

import React, { useMemo, useState } from "react";

type LegalEntityLite = {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
};

type Props = {
  usedCodes: string[];
  legalEntities: LegalEntityLite[];
};

export default function LegalEntityHierarchyCatalog({
  usedCodes,
  legalEntities,
}: Props) {
  const [search, setSearch] = useState("");

  const usedSet = useMemo(() => new Set(usedCodes), [usedCodes]);

  const filtered = useMemo(
    () =>
      legalEntities
        .filter((le) => le.is_active)
        .filter((le) => !usedSet.has(le.code))
        .filter((le) => {
          const target = `${le.code} ${le.name}`.toLowerCase();
          return target.includes(search.toLowerCase());
        })
        .slice(0, 100),
    [legalEntities, search, usedSet]
  );

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-xs">
      <div className="mb-2 font-semibold text-slate-200">Legal Entity</div>
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Cerca legal entity..."
        className="mb-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500"
      />
      <div className="mb-1 text-[10px] text-slate-500">
        Trascina una legal entity e rilasciala sulla gerarchia per aggiungerla.
      </div>
      <div className="max-h-64 space-y-1 overflow-auto">
        {filtered.map((le) => (
          <div
            key={le.id}
            draggable
            onDragStart={(e) => {
              // stesso MIME type usato già per account / cost center / divisions
              e.dataTransfer.setData("application/x-account", le.code);
              e.dataTransfer.effectAllowed = "copyMove";
            }}
            className="flex cursor-grab items-center gap-2 rounded-lg px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800 active:cursor-grabbing"
            title={`Trascina per aggiungere ${le.code} alla gerarchia`}
          >
            <span className="font-mono text-[10px] text-slate-400">
              {le.code}
            </span>
            <span className="truncate">{le.name}</span>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="py-2 text-[10px] text-slate-500">
            Nessuna legal entity disponibile per l&apos;abbinamento.
          </div>
        )}
      </div>
    </div>
  );
}
