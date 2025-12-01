"use client";

import React from "react";
import Link from "next/link";
import { DIMENSIONS } from "./dimensions-config";

export default function DataModelPage() {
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
            Documentazione
          </button>
        </div>
      </header>

      {/* Riepilogo veloce */}
      <section className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
          <p className="text-xs uppercase tracking-wide text-slate-400">
            Dimensioni
          </p>
          <p className="mt-2 text-2xl font-semibold">{DIMENSIONS.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            Principali dimensioni di analisi configurate.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
          <p className="text-xs uppercase tracking-wide text-slate-400">
            Stato modello
          </p>
          <p className="mt-2 text-sm font-medium text-emerald-400">
            In configurazione
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Nessun vincolo tecnico, dati non persistiti.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
          <p className="text-xs uppercase tracking-wide text-slate-400">
            Prossimi passi
          </p>
          <ul className="mt-2 space-y-1 text-xs text-slate-400">
            <li>• Definizione colonne minime per ogni dimensione</li>
            <li>• Regole di validazione</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
          <p className="text-xs uppercase tracking-wide text-slate-400">
            Suggerimento
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Inizia da <span className="font-medium">Legal Entity</span> e{" "}
            <span className="font-medium">Piano dei Conti</span>, sono le
            dimensioni core.
          </p>
        </div>
      </section>

      {/* Elenco dimensioni */}
      <section className="mt-2">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            Dimensioni di analisi
          </h2>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            Modello solo UI, nessun salvataggio su DB
          </div>
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          {DIMENSIONS.map((dim) => (
            <Link
              key={dim.key}
              href={`/easyreport/data-model/${dim.key}`}
              className="group rounded-2xl border border-slate-800 bg-slate-950/60 p-4 transition hover:border-indigo-500/70 hover:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">
                      {dim.code}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-50">
                      {dim.label}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {dim.description}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  {dim.badge && (
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-300">
                      {dim.badge}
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
