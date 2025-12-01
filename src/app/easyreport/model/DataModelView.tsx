"use client";

import Link from "next/link";
import { DIMENSIONS } from "./dimensions-config";

export function DataModelView() {
  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Modello dati
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Definisci le dimensioni di analisi utilizzate nel processo di
            closing e financial reporting.
          </p>
        </div>

        <div className="flex gap-2">
          <button className="rounded-xl border border-slate-700 px-3 py-2 text-sm hover:bg-slate-900">
            Impostazioni modello
          </button>
          <button className="rounded-xl bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500">
            Aggiungi dimensione
          </button>
        </div>
      </header>

      {/* Riepilogo modello */}
      <section className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 md:grid-cols-4">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Dimensioni totali
          </p>
          <p className="text-2xl font-semibold">
            {DIMENSIONS.length.toString().padStart(2, "0")}
          </p>
          <p className="text-xs text-slate-500">
            Suddivise per area di analisi
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Dimensioni obbligatorie
          </p>
          <p className="text-lg font-semibold text-amber-300">03</p>
          <p className="text-xs text-slate-500">
            Entità legale, Conto, Periodo
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Dimensioni personalizzate
          </p>
          <p className="text-lg font-semibold text-emerald-300">05</p>
          <p className="text-xs text-slate-500">
            Progetto, Prodotto, Cliente, Scenario, Driver
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Versioni del modello
          </p>
          <p className="text-lg font-semibold text-sky-300">v1.2</p>
          <p className="text-xs text-slate-500">
            Ultima modifica: 24 Nov 2025
          </p>
        </div>
      </section>

      {/* Elenco dimensioni */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-slate-200">
              Dimensioni disponibili
            </h2>
            <p className="text-xs text-slate-500">
              Configura struttura, attributi, gerarchie e regole di
              consolidamento per ogni dimensione.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200">
              <option>Ordina per codice</option>
              <option>Ordina per nome</option>
              <option>Ordina per area</option>
            </select>
            <select className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200">
              <option>Tutte le aree</option>
              <option>Reporting</option>
              <option>Gestione</option>
              <option>Fiscale</option>
            </select>
          </div>
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          {DIMENSIONS.map((dim) => (
            <Link
              key={dim.key}
              href={`/easyreport/data-model/${dim.key}`}
              className="group rounded-2xl border border-slate-800/60 p-4 transition hover:border-indigo-500/70 hover:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">
                      {dim.code}
                    </span>
                    {dim.required && (
                      <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-300">
                        Obbligatoria
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-sm font-medium text-slate-100">
                    {dim.label}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {dim.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    <span className="rounded-full border border-slate-700/70 px-2 py-0.5">
                      Membri: {dim.membersCount}
                    </span>
                    <span className="rounded-full border border-slate-700/70 px-2 py-0.5">
                      Gerarchie: {dim.hierarchiesCount}
                    </span>
                    {dim.area && (
                      <span className="rounded-full border border-slate-700/70 px-2 py-0.5">
                        Area: {dim.area}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 text-right">
                  {dim.status === "active" && (
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-emerald-300">
                      Attiva
                    </span>
                  )}
                  {dim.status === "draft" && (
                    <span className="rounded-full bg-slate-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-300">
                      Bozza
                    </span>
                  )}
                  {dim.status === "deprecated" && (
                    <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-rose-300">
                      Deprecata
                    </span>
                  )}
                  <span className="mt-auto text-xs text-indigo-400 opacity-0 transition group-hover:opacity-100">
                    Gestisci →
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
