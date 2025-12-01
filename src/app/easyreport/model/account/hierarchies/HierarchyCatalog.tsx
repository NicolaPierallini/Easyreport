"use client";

import React, { useState, useMemo } from "react";

type AccountLite = {
  id: string;
  code: string;
  name: string;
  is_posting: boolean;
};

type Props = {
  usedAccountCodes: string[]; // conti già presenti nell'albero per la gerarchia selezionata
  accounts: AccountLite[];   // conti dal DB (chart_of_accounts)
};

export default function HierarchyCatalog({ usedAccountCodes, accounts }: Props) {
  const [search, setSearch] = useState("");

  const usedSet = useMemo(
    () => new Set(usedAccountCodes),
    [usedAccountCodes]
  );

  const filtered = useMemo(
    () =>
      accounts
        .filter((acc) => {
          // solo conti di movimento
          if (!acc.is_posting) return false;
          // escludo i conti già abbinati nella gerarchia corrente
          if (usedSet.has(acc.code)) return false;

          const target = `${acc.code} ${acc.name}`.toLowerCase();
          return target.includes(search.toLowerCase());
        })
        .slice(0, 100),
    [accounts, search, usedSet]
  );

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-xs">
      <div className="mb-2 font-semibold text-slate-200">
        Conti (solo movimento)
      </div>
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Cerca conto..."
        className="mb-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500"
      />
      <div className="mb-1 text-[10px] text-slate-500">
        Trascina un conto e rilascialo sulla gerarchia per aggiungerlo. I conti
        già abbinati non sono mostrati.
      </div>
      <div className="max-h-64 space-y-1 overflow-auto">
        {filtered.map((acc) => (
          <div
            key={acc.id}
            draggable
            onDragStart={(e) => {
              // DnD verso l'albero: passiamo il codice conto
              e.dataTransfer.setData("application/x-account", acc.code);
              e.dataTransfer.effectAllowed = "copyMove";
            }}
            className="flex cursor-grab items-center gap-2 rounded-lg px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800 active:cursor-grabbing"
            title={`Trascina per aggiungere ${acc.code} alla gerarchia`}
          >
            <span className="font-mono text-[10px] text-slate-400">
              {acc.code}
            </span>
            <span className="truncate">{acc.name}</span>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="py-2 text-[10px] text-slate-500">
            Nessun conto disponibile per l&apos;abbinamento (tutti i conti di
            movimento sono già presenti in questa gerarchia o filtrati dalla
            ricerca).
          </div>
        )}
      </div>
    </div>
  );
}
