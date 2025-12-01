"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  DIMENSIONS,
  getDimensionConfig,
} from "../dimensions-config";

// Import per Legal Entity (Form + mock + tipo)
import {
  LegalEntityForm,
  MOCK_LEGAL_ENTITIES,
  LegalEntity,
} from "../legal-entity";

type Status = "ACTIVE" | "INACTIVE";

type GenericRow = {
  id: string;
  code: string;
  name: string;
  status: Status;
  description?: string;
};

export default function DimensionDetailPage() {
  const params = useParams<{ dimension: string }>();

  const rawDimension = params.dimension;
  const dimensionKey = Array.isArray(rawDimension)
    ? rawDimension[0]
    : rawDimension;

  const dimConfig = getDimensionConfig(dimensionKey ?? "");

  const [search, setSearch] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Chiudi col tasto ESC
  useEffect(() => {
    if (!isDrawerOpen) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsDrawerOpen(false);
        setEditingId(null);
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isDrawerOpen]);

  // dimension non valida
  if (!dimConfig) {
    return (
      <div className="p-6">
        <p className="text-sm text-red-400">
          Dimensione non riconosciuta: <strong>{dimensionKey}</strong>
        </p>
        <Link
          href="/easyreport/model"
          className="mt-3 inline-block text-sm text-indigo-400 hover:underline"
        >
          ← Torna al modello dati
        </Link>
      </div>
    );
  }

  const isLegalEntity = dimConfig.key === "legal-entity";

  // MOCK DATA: caso specifico per Legal Entity, generico per le altre
  const mockData = useMemo(() => {
    if (isLegalEntity) {
      return MOCK_LEGAL_ENTITIES as (LegalEntity & GenericRow)[];
    }

    const rows: GenericRow[] = [
      {
        id: "X1",
        code: `${dimConfig.code}_001`,
        name: `${dimConfig.label} di esempio 1`,
        status: "ACTIVE",
        description: "Riga di esempio a solo scopo UI.",
      },
      {
        id: "X2",
        code: `${dimConfig.code}_002`,
        name: `${dimConfig.label} di esempio 2`,
        status: "INACTIVE",
        description: "Un altro elemento di test.",
      },
    ];
    return rows;
  }, [dimConfig, isLegalEntity]);

  const filtered = (mockData as GenericRow[]).filter((row) => {
    const target = `${row.code} ${row.name} ${row.description ?? ""}`.toLowerCase();
    return target.includes(search.toLowerCase());
  });

  const openNew = () => {
    setEditingId(null);
    setIsDrawerOpen(true);
  };

  const openEdit = (id: string) => {
    setEditingId(id);
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
    setEditingId(null);
  };

  // Drawer laterale per i form – per ora gestiamo SOLO Legal Entity
  const renderDrawer = () => {
    if (!isDrawerOpen) return null;

    if (isLegalEntity) {
      const editingRow = editingId
        ? MOCK_LEGAL_ENTITIES.find((r) => r.id === editingId)
        : undefined;

      return (
        <div className="fixed inset-0 z-40 flex justify-end">
          {/* backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={closeDrawer}
          />

          {/* drawer */}
          <div className="relative z-50 flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-slate-950/95 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Legal Entity
                </p>
                <h2 className="text-sm font-semibold text-slate-50">
                  {editingRow ? "Modifica Legal Entity" : "Nuova Legal Entity"}
                </h2>
                {editingRow && (
                  <p className="mt-1 text-[11px] text-slate-400">
                    {editingRow.code} · {editingRow.name}
                  </p>
                )}
              </div>
              <button
                onClick={closeDrawer}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                aria-label="Chiudi"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <LegalEntityForm
                initialValue={editingRow}
                onSubmit={(val) => {
                  console.log("LegalEntity salvata (mock):", val);
                  // TODO: in futuro aggiornerai lo stato locale / chiamerai un'API
                  closeDrawer();
                }}
                onCancel={closeDrawer}
              />
            </div>
          </div>
        </div>
      );
    }

    // altre dimensioni: per ora nessun drawer
    return null;
  };

  return (
    <div className="relative flex flex-col gap-6 p-6">
      {/* Breadcrumb + header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <nav className="mb-1 text-xs text-slate-500">
            <Link href="/easyreport/model" className="hover:text-slate-300">
              Modello dati
            </Link>{" "}
            <span className="mx-1">/</span>
            <span className="text-slate-300">{dimConfig.label}</span>
          </nav>
          <h1 className="text-2xl font-semibold tracking-tight">
            {dimConfig.label}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            {dimConfig.description}
          </p>
        </div>

        <div className="flex gap-2">
          <button className="rounded-xl border border-slate-700 px-3 py-2 text-xs hover:bg-slate-900">
            Importa
          </button>
          <button className="rounded-xl border border-slate-700 px-3 py-2 text-xs hover:bg-slate-900">
            Esporta
          </button>
          <button
            className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-500"
            onClick={openNew}
          >
            {isLegalEntity ? "Nuova Legal Entity" : "Nuovo elemento"}
          </button>
        </div>
      </div>

      {/* Barra info + search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          <span>Mock data in memoria • Nessuna persistenza a database</span>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cerca per codice o descrizione..."
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 md:w-72"
        />
      </div>

      {/* Tabella elementi */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/80">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-950/80 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-4 py-3">Codice</th>
              <th className="px-4 py-3">Nome</th>
              {isLegalEntity && (
                <>
                  <th className="px-4 py-3">Paese</th>
                  <th className="px-4 py-3">Valuta</th>
                </>
              )}
              <th className="px-4 py-3 hidden md:table-cell">Descrizione</th>
              <th className="px-4 py-3">Stato</th>
              <th className="px-4 py-3 text-right">Azioni</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-xs">
            {filtered.map((row) => (
              <tr key={row.id} className="hover:bg-slate-900/60">
                <td className="px-4 py-2 font-mono text-[11px] text-slate-300">
                  {row.code}
                </td>
                <td className="px-4 py-2 text-slate-100">{row.name}</td>

                {isLegalEntity && "country" in row && "currency" in row && (
                  <>
                    <td className="px-4 py-2 text-slate-300">
                      {(row as LegalEntity).country}
                    </td>
                    <td className="px-4 py-2 text-slate-300">
                      {(row as LegalEntity).currency}
                    </td>
                  </>
                )}

                <td className="px-4 py-2 text-slate-400 hidden md:table-cell">
                  {row.description}
                </td>
                <td className="px-4 py-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      row.status === "ACTIVE"
                        ? "bg-emerald-500/10 text-emerald-300"
                        : "bg-slate-700/40 text-slate-300"
                    }`}
                  >
                    {row.status === "ACTIVE" ? "Attivo" : "Inattivo"}
                  </span>
                </td>
                <td className="px-4 py-2 text-right">
                  <button
                    className="text-[11px] text-indigo-400 hover:underline"
                    onClick={() => {
                      if (isLegalEntity) {
                        openEdit(row.id);
                      }
                    }}
                  >
                    Modifica
                  </button>
                </td>
              </tr>
            ))}

            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={isLegalEntity ? 7 : 5}
                  className="px-4 py-6 text-center text-xs text-slate-500"
                >
                  Nessun elemento trovato per il filtro corrente.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Switch rapido dimensioni */}
      <div className="mt-2">
        <p className="mb-2 text-xs text-slate-500">
          Passa velocemente ad un&apos;altra dimensione:
        </p>
        <div className="flex flex-wrap gap-2">
          {DIMENSIONS.map((d) => (
            <Link
              key={d.key}
              href={`/easyreport/model/${d.key}`}
              className={`rounded-full border px-3 py-1 text-[11px] ${
                d.key === dimConfig.key
                  ? "border-indigo-500 bg-indigo-500/10 text-indigo-100"
                  : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500"
              }`}
            >
              {d.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Drawer laterale */}
      {renderDrawer()}
    </div>
  );
}
