"use client";

import React, { useEffect, useMemo, useState } from "react";
import GenericTable from "@/app/easyreport/data-model/[dimension]/components/GenericTable";
import {
  fetchFinancialFactsPage,
  type FactFinancialRow,
} from "@/lib/financial-data-repository";

type TableRow = FactFinancialRow & {
  legal_entity_display: string;
  account_display: string;
  cost_center_display: string;
  division_display: string;
  scenario_display: string;
  version_display: string;
  period_display: string;
  currency_display: string;
};

const FinancialDataTable: React.FC = () => {
  const [rows, setRows] = useState<TableRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Caricamento dati dalla fact table
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        // per ora carichiamo la prima "pagina larga" (1000 righe)
        const result = await fetchFinancialFactsPage({
          page: 1,
          pageSize: 1000,
          filters: {},
        });

        if (cancelled) return;

        const mapped: TableRow[] = result.rows.map((r) => ({
          ...r,
          legal_entity_display: [
            r.legal_entity_code,
            r.legal_entity_name,
          ]
            .filter(Boolean)
            .join(" · "),
          account_display: [r.account_code, r.account_name]
            .filter(Boolean)
            .join(" · "),
          cost_center_display: [r.cost_center_code, r.cost_center_name]
            .filter(Boolean)
            .join(" · "),
          division_display: [r.division_code, r.division_name]
            .filter(Boolean)
            .join(" · "),
          scenario_display: [r.scenario_code, r.scenario_name]
            .filter(Boolean)
            .join(" · "),
          version_display: [r.version_code, r.version_name]
            .filter(Boolean)
            .join(" · "),
          period_display: [r.period_code, r.period_name]
            .filter(Boolean)
            .join(" · "),
          currency_display: [r.currency_code, r.currency_name]
            .filter(Boolean)
            .join(" · "),
        }));

        setRows(mapped);
      } catch (err: any) {
        console.error("Errore caricamento dati finanziari:", err);
        setError(err?.message ?? "Errore inatteso nel caricamento dati.");
      } finally {
        setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  // Definizione colonne per GenericTable (stesso schema delle dimensioni)
  const columns = useMemo(
    () => [
      {
        key: "legal_entity",
        label: "Legal Entity",
        field: "legal_entity_display",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "account",
        label: "Account",
        field: "account_display",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "cost_center",
        label: "Centro di costo",
        field: "cost_center_display",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "division",
        label: "Divisione",
        field: "division_display",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "scenario",
        label: "Scenario",
        field: "scenario_display",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "version",
        label: "Versione",
        field: "version_display",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "period",
        label: "Periodo",
        field: "period_display",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "currency",
        label: "Valuta",
        field: "currency_display",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "posting_layer",
        label: "Layer",
        field: "posting_layer",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "document_type",
        label: "Tipo documento",
        field: "document_type",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "amount_lc",
        label: "Importo LC",
        field: "amount_lc",
        sortable: true,
        type: "number" as const,
      },
      {
        key: "amount_gc",
        label: "Importo GC",
        field: "amount_gc",
        sortable: true,
        type: "number" as const,
      },
    ],
    []
  );

  // Filtro search, come nelle altre dimensioni
  const filteredRows = useMemo(() => {
    if (!search) return rows;

    const q = search.toLowerCase();

    return rows.filter((r) => {
      const target = [
        r.legal_entity_display,
        r.account_display,
        r.cost_center_display,
        r.division_display,
        r.scenario_display,
        r.version_display,
        r.period_display,
        r.currency_display,
        r.posting_layer,
        r.document_type,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return target.includes(q);
    });
  }, [rows, search]);

  return (
    <>
      {/* Barra info + pulsanti (stile Divisioni, ma senza tab) */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-3 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex h-2 w-2 rounded-full ${
                error ? "bg-red-400" : "bg-emerald-400"
              }`}
            />
            <span>
              Dati finanziari collegati a Supabase
              {loading && " • caricamento in corso..."}
              {error && " • errore nel caricamento (vedi console)"}
            </span>
          </div>
          <p>
            Fact table per closing e reportistica, con una riga per combinazione
            di dimensioni (LE, Account, CC, Divisione, Scenario, Versione,
            Periodo, Currency, Layer, Tipo documento).
          </p>
        </div>

        <div className="flex flex-col gap-2 md:items-end">
          <div className="flex items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca per entità, account, scenario, versione..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 md:w-72"
            />
          </div>
          <div className="flex gap-2">
            <button className="rounded-xl border border-slate-700 px-3 py-2 text-xs hover:bg-slate-900">
              Importa
            </button>
            <button className="rounded-xl border border-slate-700 px-3 py-2 text-xs hover:bg-slate-900">
              Esporta
            </button>
            {/* In futuro: apertura SideDrawer per nuova riga */}
            {/* <button
              className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-500"
              onClick={openNew}
            >
              Nuovo movimento
            </button> */}
          </div>
        </div>
      </div>

      {/* Griglia tabellare, stessa UX delle dimensioni via GenericTable */}
      <GenericTable
        rows={filteredRows}
        columns={columns}
        // per ora niente onEdit: aggiungeremo SideDrawer quando avremo il form
        filterKey={search}
      />
    </>
  );
};

export default FinancialDataTable;
