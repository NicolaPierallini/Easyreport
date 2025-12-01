"use client";

import React, { useCallback, useMemo, useState } from "react";
import GenericTable from "@/app/easyreport/data-model/[dimension]/components/GenericTable";
import {
  PnlReportRequest,
  PnlReportResponse,
} from "@/lib/reporting/reporting-types";

type ViewState = {
  request: PnlReportRequest;
  lastAppliedRequest: PnlReportRequest | null;
};

type TableColumnDef = {
  key: string;
  label: string;
  type?: "string" | "number";
};

type TableRow = {
  id: string;
  rowCode: string;
  label: string;
  isSubtotal: boolean;
  [key: string]: string | number | boolean | null;
};

type InternalRow = {
  id: string;
  rowCode: string;
  label: string;
  level: number;
  isSubtotal: boolean;
  values: Record<string, number | null>;
};

const CURRENT_YEAR = new Date().getFullYear();

const defaultRequest: PnlReportRequest = {
  fiscalYear: CURRENT_YEAR,
  timeViewMode: "YTD",
  scenarioActualCode: "ACT",
  scenarioBudgetCode: "BUD",
  versionActualCode: "FINAL",
  versionBudgetCode: "FINAL",
  legalEntityCodes: [],
  costCenterCodes: [],
  divisionCodes: [],
  layoutCode: "ANNUAL",
};

export default function PnlReportPage() {
  const [view, setView] = useState<ViewState>({
    request: defaultRequest,
    lastAppliedRequest: null,
  });
  const [report, setReport] = useState<PnlReportResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [legalEntityCodesInput, setLegalEntityCodesInput] = useState("");
  const [costCenterCodesInput, setCostCenterCodesInput] = useState("");
  const [divisionCodesInput, setDivisionCodesInput] = useState("");

  const parseCodes = (value: string): string[] =>
    value
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

  const handleApplyFilters = useCallback(async () => {
    const request: PnlReportRequest = {
      ...view.request,
      legalEntityCodes: parseCodes(legalEntityCodesInput),
      costCenterCodes: parseCodes(costCenterCodesInput),
      divisionCodes: parseCodes(divisionCodesInput),
    };

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/reports/pnl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });

      if (!res.ok) {
        const text = await res.text();
        console.error("P&L report failed. Raw response:", text);

        let body: any = {};
        try {
          body = JSON.parse(text);
        } catch {
          // ignore
        }

        throw new Error(
          body.error ||
            body.details ||
            text ||
            "Errore generazione report P&L (nessun dettaglio dal server)"
        );
      }

      const data = (await res.json()) as PnlReportResponse;
      setReport(data);
      setView((prev) => ({ ...prev, lastAppliedRequest: request }));
    } catch (err: any) {
      console.error("Errore chiamata /api/reports/pnl:", err);
      setError(err.message || "Errore generazione report");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [view.request, legalEntityCodesInput, costCenterCodesInput, divisionCodesInput]);

  const { tableRows, tableColumns } = useMemo(() => {
    if (!report) {
      return { tableRows: [] as TableRow[], tableColumns: [] as TableColumnDef[] };
    }
    return buildPivotTable(report);
  }, [report]);

  return (
    <div className="flex flex-col gap-4 p-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-100">
          Conto Economico - Actual vs Budget
        </h1>
        <p className="text-sm text-slate-400">
          Report P&amp;L con confronto Actual vs Budget, con supporto YTD/MTD e
          layout annuale o mensile.
        </p>
      </header>

      {/* FILTRI */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
          <label className="flex flex-col text-xs text-slate-400 gap-1">
            Fiscal year
            <input
              type="number"
              className="rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-slate-100 text-sm"
              value={view.request.fiscalYear}
              onChange={(e) =>
                setView((prev) => ({
                  ...prev,
                  request: {
                    ...prev.request,
                    fiscalYear: Number(e.target.value),
                  },
                }))
              }
            />
          </label>

          <label className="flex flex-col text-xs text-slate-400 gap-1">
            Scenario Actual
            <input
              type="text"
              className="rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-slate-100 text-sm"
              value={view.request.scenarioActualCode}
              onChange={(e) =>
                setView((prev) => ({
                  ...prev,
                  request: {
                    ...prev.request,
                    scenarioActualCode: e.target.value,
                  },
                }))
              }
            />
          </label>

          <label className="flex flex-col text-xs text-slate-400 gap-1">
            Version Actual
            <input
              type="text"
              className="rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-slate-100 text-sm"
              value={view.request.versionActualCode}
              onChange={(e) =>
                setView((prev) => ({
                  ...prev,
                  request: {
                    ...prev.request,
                    versionActualCode: e.target.value,
                  },
                }))
              }
            />
          </label>

          <label className="flex flex-col text-xs text-slate-400 gap-1">
            Scenario Budget
            <input
              type="text"
              className="rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-slate-100 text-sm"
              value={view.request.scenarioBudgetCode ?? ""}
              onChange={(e) =>
                setView((prev) => ({
                  ...prev,
                  request: {
                    ...prev.request,
                    scenarioBudgetCode: e.target.value || undefined,
                  },
                }))
              }
            />
          </label>

          <label className="flex flex-col text-xs text-slate-400 gap-1">
            Version Budget
            <input
              type="text"
              className="rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-slate-100 text-sm"
              value={view.request.versionBudgetCode ?? ""}
              onChange={(e) =>
                setView((prev) => ({
                  ...prev,
                  request: {
                    ...prev.request,
                    versionBudgetCode: e.target.value || undefined,
                  },
                }))
              }
            />
          </label>

          <label className="flex flex-col text-xs text-slate-400 gap-1">
            Time View
            <select
              className="rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-slate-100 text-sm"
              value={view.request.timeViewMode}
              onChange={(e) =>
                setView((prev) => ({
                  ...prev,
                  request: {
                    ...prev.request,
                    timeViewMode:
                      e.target.value as PnlReportRequest["timeViewMode"],
                  },
                }))
              }
            >
              <option value="YTD">YTD (Progressivo)</option>
              <option value="MTD">MTD (Mensile)</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <label className="flex flex-col text-xs text-slate-400 gap-1">
            Layout
            <select
              className="rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-slate-100 text-sm"
              value={view.request.layoutCode}
              onChange={(e) =>
                setView((prev) => ({
                  ...prev,
                  request: {
                    ...prev.request,
                    layoutCode:
                      e.target.value as PnlReportRequest["layoutCode"],
                  },
                }))
              }
            >
              <option value="ANNUAL">Annual (totale anno)</option>
              <option value="MONTHLY">Monthly (12 colonne)</option>
            </select>
          </label>

          <label className="flex flex-col text-xs text-slate-400 gap-1">
            Legal Entity (codici, separati da virgola)
            <input
              type="text"
              className="rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-slate-100 text-sm"
              value={legalEntityCodesInput}
              onChange={(e) => setLegalEntityCodesInput(e.target.value)}
              placeholder="es. IT01, FR01"
            />
          </label>

          <label className="flex flex-col text-xs text-slate-400 gap-1">
            Cost Center (codici, separati da virgola)
            <input
              type="text"
              className="rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-slate-100 text-sm"
              value={costCenterCodesInput}
              onChange={(e) => setCostCenterCodesInput(e.target.value)}
              placeholder="opzionale"
            />
          </label>

          <label className="flex flex-col text-xs text-slate-400 gap-1">
            Division (codici, separati da virgola)
            <input
              type="text"
              className="rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-slate-100 text-sm"
              value={divisionCodesInput}
              onChange={(e) => setDivisionCodesInput(e.target.value)}
              placeholder="opzionale"
            />
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          {view.lastAppliedRequest && (
            <span className="text-xs text-slate-500">
              Ultimo aggiornamento su anno {view.lastAppliedRequest.fiscalYear},
              layout {view.lastAppliedRequest.layoutCode}, view{" "}
              {view.lastAppliedRequest.timeViewMode}, scen{" "}
              {view.lastAppliedRequest.scenarioActualCode}/
              {view.lastAppliedRequest.scenarioBudgetCode ?? "-"}, ver{" "}
              {view.lastAppliedRequest.versionActualCode}/
              {view.lastAppliedRequest.versionBudgetCode ?? "-"}
            </span>
          )}
          <button
            type="button"
            onClick={handleApplyFilters}
            disabled={loading}
            className="rounded-md bg-indigo-600 hover:bg-indigo-500 px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {loading ? "Caricamento..." : "Aggiorna report"}
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-md border border-red-500/60 bg-red-950/40 px-4 py-2 text-sm text-red-200">
          {error}
        </div>
      )}

      <section className="flex-1 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
        {!report && !loading && (
          <div className="text-sm text-slate-400">
            Imposta i filtri e clicca{" "}
            <span className="font-semibold">Aggiorna report</span> per
            visualizzare il Conto Economico.
          </div>
        )}

        {report && (
          <GenericTable
            columns={[
              {
                key: "label",
                label: "Voce",
                field: "label",
                type: "string",
              },
              ...tableColumns.map((c) => ({
                key: c.key,
                label: c.label,
                field: c.key,
                type: c.type,
              })),
            ]}
            rows={tableRows}
            filterKey={JSON.stringify(view.lastAppliedRequest)}
          />
        )}
      </section>
    </div>
  );
}

function buildPivotTable(report: PnlReportResponse): {
  tableColumns: TableColumnDef[];
  tableRows: TableRow[];
} {
  const { rows, columns, periods, data } = report;

  const cellMap = new Map<string, number | null>();
  for (const cell of data) {
    const key = makeCellKey(
      cell.rowCode,
      cell.columnId,
      cell.periodNumber ?? undefined
    );
    cellMap.set(key, cell.value ?? 0);
  }

  const tableColumns: TableColumnDef[] = [];
  const internalRows: InternalRow[] = [];

  if (!periods || periods.length === 0) {
    // ANNUAL
    for (const col of columns) {
      tableColumns.push({
        key: col.id,
        label: col.label,
        type: "number",
      });
    }

    for (const row of rows) {
      const baseLabel =
        row.level > 0 ? `${"  ".repeat(row.level)}${row.label}` : row.label;

      const values: Record<string, number | null> = {};
      for (const col of columns) {
        const key = makeCellKey(row.rowCode, col.id, undefined);
        const v = cellMap.get(key);
        values[col.id] = typeof v === "number" ? v : v == null ? null : Number(v);
      }

      internalRows.push({
        id: row.rowCode,
        rowCode: row.rowCode,
        label: baseLabel,
        level: row.level,
        isSubtotal: row.isSubtotal,
        values,
      });
    }
  } else {
    // MONTHLY
    for (const period of periods) {
      for (const col of columns) {
        const colKey = `${col.id}_P${period.number}`;
        const headerLabel = `${period.label} ${col.label}`;
        tableColumns.push({
          key: colKey,
          label: headerLabel,
          type: "number",
        });
      }
    }

    for (const row of rows) {
      const baseLabel =
        row.level > 0 ? `${"  ".repeat(row.level)}${row.label}` : row.label;

      const values: Record<string, number | null> = {};

      for (const period of periods) {
        for (const col of columns) {
          const key = makeCellKey(row.rowCode, col.id, period.number);
          const flatKey = `${col.id}_P${period.number}`;
          const v = cellMap.get(key);
          values[flatKey] = typeof v === "number" ? v : v == null ? null : Number(v);
        }
      }

      internalRows.push({
        id: row.rowCode,
        rowCode: row.rowCode,
        label: baseLabel,
        level: row.level,
        isSubtotal: row.isSubtotal,
        values,
      });
    }
  }

  // 🔹 subtotali lato client (somma righe precedenti non-subtotal)
  applyClientSubtotals(internalRows, tableColumns);

  const tableRows: TableRow[] = internalRows.map((r) => {
    const tRow: TableRow = {
      id: r.id,
      rowCode: r.rowCode,
      label: r.label,
      isSubtotal: r.isSubtotal,
    };

    for (const col of tableColumns) {
      tRow[col.key] = r.values[col.key];
    }

    return tRow;
  });

  return { tableColumns, tableRows };
}

/**
 * Subtotale = somma delle righe NON subtotal immediatamente precedenti,
 * fino alla riga subtotal precedente (o inizio report).
 *
 * Esempio:
 * Ricavi
 * Ammortamenti
 * Margine lordo   (subtotal) -> somma Ricavi + Ammortamenti
 * Costi operativi
 * EBITDA          (subtotal) -> somma Costi operativi
 */
function applyClientSubtotals(
  rows: InternalRow[],
  columns: TableColumnDef[]
): void {
  const numericKeys = columns
    .filter((c) => c.type === "number")
    .map((c) => c.key);

  for (let i = 0; i < rows.length; i++) {
    const subtotalRow = rows[i];
    if (!subtotalRow.isSubtotal) continue;

    const childRows: InternalRow[] = [];
    let j = i - 1;

    while (j >= 0 && !rows[j].isSubtotal) {
      childRows.push(rows[j]);
      j--;
    }

    if (!childRows.length) continue;

    for (const key of numericKeys) {
      let sum = 0;
      let hasAny = false;

      for (const child of childRows) {
        const v = child.values[key];
        if (typeof v === "number") {
          sum += v;
          hasAny = true;
        }
      }

      subtotalRow.values[key] = hasAny ? sum : null;
    }
  }
}

function makeCellKey(
  rowCode: string,
  columnId: string,
  periodNumber?: number
): string {
  return `${rowCode}|${columnId}|${periodNumber ?? ""}`;
}
