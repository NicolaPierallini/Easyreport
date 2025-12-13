// src/components/easyreport/financial-data/FinancialDataTable.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import GenericTable from "@/app/easyreport/data-model/[dimension]/components/GenericTable";
import {
  fetchFinancialFactsPage,
  type FactFinancialRow,
} from "@/lib/financial-data-repository";
import { useScenarios } from "@/hooks/useScenarios";
import { supabase } from "@/lib/supabaseClient";
import * as XLSX from "xlsx";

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

type ImportRow = {
  legal_entity_code: string;
  account_code: string;
  cost_center_code?: string | null;
  division_code?: string | null;
  scenario_code: string;
  version_code: string;
  period_code: string;
  currency_code: string;
  posting_layer?: string | null;
  document_type?: string | null;
  data_source?: string | null;
  amount_lc?: number | null;
  amount_gc?: number | null;
  quantity?: number | null;
};

const FinancialDataTable: React.FC = () => {
  const [rows, setRows] = useState<TableRow[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [errorData, setErrorData] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [importing, setImporting] = useState(false);
  const [importInfo, setImportInfo] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportFilename, setExportFilename] = useState("dati-finanziari.xlsx");
  const [showExportDialog, setShowExportDialog] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // filtro scenario (via codice; la vista espone i code)
  const { scenarios, loading: loadingScenarios, error: errorScenarios } =
    useScenarios();
  const [selectedScenarioCode, setSelectedScenarioCode] = useState("");

  const loadData = React.useCallback(
    async (scenarioCode: string) => {
      if (!scenarioCode) {
        setRows([]);
        setErrorData(null);
        return;
      }

      try {
        setLoadingData(true);
        setErrorData(null);

        const result = await fetchFinancialFactsPage({
          page: 1,
          pageSize: 1000,
          filters: {
            scenarioCode,
          },
        });

        const mapped: TableRow[] = result.rows.map((r) => ({
          ...r,
          legal_entity_display: [r.legal_entity_code, r.legal_entity_name]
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
        setErrorData(err?.message ?? "Errore inatteso nel caricamento dati.");
      } finally {
        setLoadingData(false);
      }
    },
    []
  );

  // Caricamento dati dalla fact table, solo dopo selezione scenario
  useEffect(() => {
    void loadData(selectedScenarioCode);
  }, [selectedScenarioCode, loadData]);

  const handleImportClick = () => {
    setImportInfo(null);
    fileInputRef.current?.click();
  };

  const openExportDialog = () => {
    setShowExportDialog(true);
  };

  const closeExportDialog = () => {
    if (exporting) return;
    setShowExportDialog(false);
  };

  const handleExport = async () => {
    if (!selectedScenarioCode) {
      setShowExportDialog(false);
      return;
    }
    try {
      setExporting(true);
      const data = filteredRows.map((r) => ({
        legal_entity_code: r.legal_entity_code,
        account_code: r.account_code,
        cost_center_code: r.cost_center_code ?? "",
        division_code: r.division_code ?? "",
        scenario_code: r.scenario_code,
        version_code: r.version_code,
        period_code: r.period_code,
        currency_code: r.currency_code,
        posting_layer: r.posting_layer,
        document_type: r.document_type,
        data_source: r.data_source ?? "",
        amount_lc: r.amount_lc,
        amount_gc: r.amount_gc,
        quantity: r.quantity ?? "",
      }));

      const sheet = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, sheet, "dati_finanziari");
      XLSX.writeFile(wb, exportFilename || "dati-finanziari.xlsx");
    } catch (err) {
      console.error("Errore durante export XLS:", err);
    } finally {
      setExporting(false);
      setShowExportDialog(false);
    }
  };

  const handleImportFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ): Promise<void> => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      setImporting(true);
      setImportInfo(null);

      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) throw new Error("Nessun foglio trovato nel file.");

      const sheet = workbook.Sheets[sheetName];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, {
        defval: null,
      });

      if (!rawRows.length) {
        throw new Error("Il file caricato è vuoto.");
      }

      const normalized: ImportRow[] = rawRows.map((r) => ({
        legal_entity_code: (r.legal_entity_code ?? "").toString().trim(),
        account_code: (r.account_code ?? "").toString().trim(),
        cost_center_code: r.cost_center_code
          ? r.cost_center_code.toString().trim()
          : null,
        division_code: r.division_code ? r.division_code.toString().trim() : null,
        scenario_code: (r.scenario_code ?? "").toString().trim(),
        version_code: (r.version_code ?? "").toString().trim(),
        period_code: (r.period_code ?? "").toString().trim(),
        currency_code: (r.currency_code ?? "").toString().trim(),
        posting_layer: r.posting_layer ? r.posting_layer.toString().trim() : null,
        document_type: r.document_type ? r.document_type.toString().trim() : null,
        data_source: r.data_source ? r.data_source.toString().trim() : null,
        amount_lc:
          r.amount_lc !== null && r.amount_lc !== undefined
            ? Number(r.amount_lc)
            : null,
        amount_gc:
          r.amount_gc !== null && r.amount_gc !== undefined
            ? Number(r.amount_gc)
            : null,
        quantity:
          r.quantity !== null && r.quantity !== undefined
            ? Number(r.quantity)
            : null,
      }));

      if (
        normalized.some(
          (r) =>
            !r.legal_entity_code ||
            !r.account_code ||
            !r.currency_code ||
            !r.scenario_code ||
            !r.version_code ||
            !r.period_code
        )
      ) {
        throw new Error(
          "Colonne obbligatorie mancanti: legal_entity_code, account_code, currency_code, scenario_code, version_code, period_code."
        );
      }

      const scenarioCodes = Array.from(
        new Set(normalized.map((r) => r.scenario_code).filter(Boolean))
      );
      const versionCodes = Array.from(
        new Set(normalized.map((r) => r.version_code).filter(Boolean))
      );
      const periodCodes = Array.from(
        new Set(normalized.map((r) => r.period_code).filter(Boolean))
      );

      const payloadRows = normalized.map((r) => ({
        legal_entity_code: r.legal_entity_code,
        account_code: r.account_code,
        cost_center_code: r.cost_center_code,
        division_code: r.division_code,
        scenario_code: r.scenario_code,
        version_code: r.version_code,
        period_code: r.period_code,
        currency_code: r.currency_code,
        posting_layer: r.posting_layer ?? "INPUT",
        document_type: r.document_type ?? "Original Amount",
        data_source: r.data_source ?? "IMPORT_XLS",
        amount_lc: r.amount_lc ?? 0,
        amount_gc: r.amount_gc ?? 0,
        quantity: r.quantity ?? null,
      }));

      const fetchIdMap = async (table: string, codes: string[]) => {
        if (!codes.length) return new Map<string, string>();
        const { data, error } = await supabase
          .from(table)
          .select("id, code")
          .in("code", codes);
        if (error) {
          throw new Error(
            `Errore caricamento ${table}: ${error.message || "errore"}`
          );
        }
        const map = new Map<string, string>();
        (data ?? []).forEach((row: any) => map.set(row.code, row.id));
        return map;
      };

      const accountCodes = Array.from(
        new Set(payloadRows.map((r) => r.account_code).filter(Boolean))
      );
      const legalCodes = Array.from(
        new Set(payloadRows.map((r) => r.legal_entity_code).filter(Boolean))
      );
      const costCenterCodes = Array.from(
        new Set(payloadRows.map((r) => r.cost_center_code).filter(Boolean))
      );
      const divisionCodes = Array.from(
        new Set(payloadRows.map((r) => r.division_code).filter(Boolean))
      );
      const currencyCodes = Array.from(
        new Set(payloadRows.map((r) => r.currency_code).filter(Boolean))
      );

      const [
        scenarioMap,
        versionMap,
        periodMap,
        accountMap,
        legalMap,
        costCenterMap,
        divisionMap,
        currencyMap,
      ] = await Promise.all([
        fetchIdMap("scenario_dimension", scenarioCodes),
        fetchIdMap("version_dimension", versionCodes),
        fetchIdMap("dim_period", periodCodes),
        fetchIdMap("chart_of_accounts", accountCodes),
        fetchIdMap("legal_entities", legalCodes),
        fetchIdMap("cost_centers", costCenterCodes),
        fetchIdMap("divisions", divisionCodes),
        fetchIdMap("currency_dimension", currencyCodes),
      ]);

      const missingScenario = scenarioCodes.filter((c) => !scenarioMap.get(c));
      const missingVersion = versionCodes.filter((c) => !versionMap.get(c));
      const missingPeriod = periodCodes.filter((c) => !periodMap.get(c));
      const missingAccounts = accountCodes.filter((c) => !accountMap.get(c));
      const missingLegal = legalCodes.filter((c) => !legalMap.get(c));
      const missingCurrency = currencyCodes.filter((c) => !currencyMap.get(c));

      if (
        missingScenario.length ||
        missingVersion.length ||
        missingPeriod.length ||
        missingAccounts.length ||
        missingLegal.length ||
        missingCurrency.length
      ) {
        throw new Error(
          `Codici mancanti. Scenario: [${missingScenario.join(
            ", "
          )}] Versione: [${missingVersion.join(", ")}] Periodo: [${missingPeriod.join(
            ", "
          )}] Account: [${missingAccounts.join(
            ", "
          )}] Legal Entity: [${missingLegal.join(
            ", "
          )}] Currency: [${missingCurrency.join(", ")}]`
        );
      }

      const combos = Array.from(
        new Set(
          normalized.map(
            (r) =>
              `${r.scenario_code}|||${r.version_code}|||${r.period_code}`
          )
        )
      ).map((key) => {
        const [s, v, p] = key.split("|||");
        return {
          scenarioCode: s,
          versionCode: v,
          periodCode: p,
          scenarioId: scenarioMap.get(s)!,
          versionId: versionMap.get(v)!,
          periodId: periodMap.get(p)!,
        };
      });

      const toInsert = payloadRows.map((r) => {
        const scenarioId = scenarioMap.get(r.scenario_code)!;
        const versionId = versionMap.get(r.version_code)!;
        const periodId = periodMap.get(r.period_code)!;
        const accountId = accountMap.get(r.account_code)!;
        const legalId = legalMap.get(r.legal_entity_code)!;
        const currencyId = currencyMap.get(r.currency_code)!;
        const costCenterId = r.cost_center_code
          ? costCenterMap.get(r.cost_center_code) ?? null
          : null;
        const divisionId = r.division_code
          ? divisionMap.get(r.division_code) ?? null
          : null;

        return {
          legal_entity_id: legalId,
          account_id: accountId,
          cost_center_id: costCenterId,
          division_id: divisionId,
          scenario_id: scenarioId,
          version_id: versionId,
          period_id: periodId,
          currency_id: currencyId,
          posting_layer: r.posting_layer ?? "INPUT",
          document_type: r.document_type ?? "Original Amount",
          data_source: r.data_source ?? "IMPORT_XLS",
          amount_lc: Number(r.amount_lc ?? 0),
          amount_gc: Number(r.amount_gc ?? 0),
          quantity:
            r.quantity !== null && r.quantity !== undefined
              ? Number(r.quantity)
              : null,
          is_locked: false,
          is_manual: true,
          comment: null,
        };
      });

      for (const combo of combos) {
        const { error: deleteError } = await supabase
          .from("fact_financial_data")
          .delete()
          .match({
            scenario_id: combo.scenarioId,
            version_id: combo.versionId,
            period_id: combo.periodId,
          });

        if (deleteError) {
          throw new Error(
            `Errore cancellazione dati esistenti per ${combo.scenarioCode}/${combo.versionCode}/${combo.periodCode}: ${
              deleteError.message || "errore"
            }`
          );
        }
      }

      const chunkSize = 500;
      for (let i = 0; i < toInsert.length; i += chunkSize) {
        const slice = toInsert.slice(i, i + chunkSize);
        const { error: insertError } = await supabase
          .from("fact_financial_data")
          .insert(slice);
        if (insertError) {
          throw new Error(
            `Errore inserimento batch ${i}-${i + slice.length}: ${
              insertError.message || "errore"
            }`
          );
        }
      }

      setImportInfo(
        `Import completato: ${payloadRows.length} righe su ${combos.length} combinazioni scenario/versione/periodo.`
      );
      const scenarioToReload =
        selectedScenarioCode || (scenarioCodes.length ? scenarioCodes[0] : "");
      if (scenarioToReload) {
        setSelectedScenarioCode(scenarioToReload);
        await loadData(scenarioToReload);
      }
    } catch (err: any) {
      console.error("Errore durante l'import XLS:", err);
      setImportInfo(err?.message ?? "Errore inatteso nell'import.");
    } finally {
      setImporting(false);
    }
  };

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

  const hasError = !!errorData || !!errorScenarios;

  return (
    <>
      {/* Barra info + filtro scenario + search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-3 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex h-2 w-2 rounded-full ${
                hasError
                  ? "bg-red-400"
                  : loadingData
                  ? "bg-amber-400"
                  : "bg-emerald-400"
              }`}
            />
            <span>
              Dati finanziari collegati a Supabase
              {loadingData && " • caricamento in corso..."}
              {errorData && " • errore nel caricamento (vedi console)"}
            </span>
          </div>
          <p>
            Fact table per closing e reportistica, con una riga per combinazione
            di dimensioni (LE, Account, CC, Divisione, Scenario, Versione,
            Periodo, Currency, Layer, Tipo documento). I dati vengono caricati
            solo dopo la selezione di uno scenario.
          </p>
        </div>

        <div className="flex flex-col gap-2 md:items-end">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] text-slate-400">Scenario</label>
            <select
              disabled={loadingScenarios || !!errorScenarios}
              value={selectedScenarioCode}
              onChange={(e) => setSelectedScenarioCode(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 md:w-72"
            >
              <option value="">— Seleziona scenario —</option>
              {scenarios?.map((s: any) => (
                <option key={s.id} value={s.code}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>
            {errorScenarios && (
              <span className="text-[11px] text-red-400">
                Errore nel caricamento degli scenari
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca per entità, account, scenario, versione..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 md:w-72"
            />
          </div>

          <div className="flex flex-col gap-1 md:items-end">
            <div className="flex gap-2">
              <button
                disabled={importing}
                onClick={handleImportClick}
                className="rounded-xl border border-slate-700 px-3 py-2 text-xs hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {importing ? "Import in corso..." : "Importa"}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xls,.xlsx"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                disabled={!selectedScenarioCode || exporting}
                onClick={openExportDialog}
                className="rounded-xl border border-slate-700 px-3 py-2 text-xs hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exporting ? "Export..." : "Esporta"}
              </button>
            </div>
            {importInfo && (
              <div className="text-[11px] text-slate-300">
                {importInfo}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Griglia tabellare / placeholder se nessuno scenario selezionato */}
      {!selectedScenarioCode ? (
        <div className="mt-3 rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-6 text-sm text-slate-400">
          Nessuno scenario selezionato. Scegli uno scenario per eseguire la
          query su <code>fact_financial_data_vw</code> e visualizzare i dati.
        </div>
      ) : (
        <GenericTable
          rows={filteredRows}
          columns={columns}
          // per ora niente onEdit: aggiungeremo SideDrawer quando avremo il form
          filterKey={search}
        />
      )}

      <ExportDialog
        open={showExportDialog}
        filename={exportFilename}
        onFilenameChange={setExportFilename}
        onConfirm={handleExport}
        onCancel={closeExportDialog}
        exporting={exporting}
      />
    </>
  );
};

export default FinancialDataTable;

// ------------------------------------------------------------------
// Dialog semplice per nome file export
// ------------------------------------------------------------------

type ExportDialogProps = {
  open: boolean;
  filename: string;
  onFilenameChange: (v: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
  exporting: boolean;
};

function ExportDialog({
  open,
  filename,
  onFilenameChange,
  onConfirm,
  onCancel,
  exporting,
}: ExportDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-950 p-4 shadow-xl">
        <div className="mb-3">
          <h2 className="text-sm font-semibold text-slate-100">Esporta dati</h2>
          <p className="text-[11px] text-slate-400">
            Inserisci il nome del file Excel che verrà scaricato.
          </p>
        </div>

        <div className="space-y-2 text-xs">
          <label className="text-[11px] text-slate-400">Nome file</label>
          <input
            value={filename}
            onChange={(e) => onFilenameChange(e.target.value)}
            className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
            placeholder="dati-finanziari.xlsx"
          />
        </div>

        <div className="mt-4 flex justify-end gap-2 text-[11px]">
          <button
            type="button"
            onClick={onCancel}
            disabled={exporting}
            className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-200 hover:bg-slate-900 disabled:opacity-60"
          >
            Annulla
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={exporting}
            className="rounded-md bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {exporting ? "Esporto..." : "Esporta"}
          </button>
        </div>
      </div>
    </div>
  );
}
