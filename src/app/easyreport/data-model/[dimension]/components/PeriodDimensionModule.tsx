"use client";

import React, {
  useMemo,
  useState,
  useEffect,
  useCallback,
  MouseEvent as ReactMouseEvent,
} from "react";
import { usePeriods } from "@/hooks/usePeriods";
import type { DbPeriod, PeriodGrain } from "@/lib/periods-repository";
import SideDrawer from "./SideDrawer";

// ---------- Helpers date ----------

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  const dd = new Date(date);
  dd.setDate(dd.getDate() + days);
  return dd;
}

function addMonths(date: Date, months: number): Date {
  const dd = new Date(date);
  dd.setMonth(dd.getMonth() + months);
  return dd;
}

const MONTH_NAMES = [
  "Gennaio",
  "Febbraio",
  "Marzo",
  "Aprile",
  "Maggio",
  "Giugno",
  "Luglio",
  "Agosto",
  "Settembre",
  "Ottobre",
  "Novembre",
  "Dicembre",
];

// ---------- Tipo parametri generazione ----------

type GenerateParams = {
  fiscalYear: number;
  fiscalYearStart: string; // ISO date
  grain: PeriodGrain; // YEAR | QUARTER | MONTH | DAY
};

// ---------- Tipi interni ----------

type Props = {
  dimConfig: any;
};

type TreeNode = DbPeriod & { children: TreeNode[] };

// colonne tabellari selezionabili
type ColumnKey =
  | "fiscal_year"
  | "code"
  | "name"
  | "grain"
  | "start_date"
  | "end_date"
  | "parent_code"
  | "is_leaf"
  | "is_open_for_data_entry";

type ColumnConfig = {
  key: ColumnKey;
  label: string;
  defaultWidth: number;
};

const ALL_COLUMNS: ColumnConfig[] = [
  { key: "fiscal_year", label: "FY", defaultWidth: 60 },
  { key: "code", label: "Codice", defaultWidth: 120 },
  { key: "name", label: "Nome", defaultWidth: 160 },
  { key: "grain", label: "Grain", defaultWidth: 80 },
  { key: "start_date", label: "Data inizio", defaultWidth: 110 },
  { key: "end_date", label: "Data fine", defaultWidth: 110 },
  { key: "parent_code", label: "Parent", defaultWidth: 130 },
  { key: "is_leaf", label: "Leaf", defaultWidth: 60 },
  { key: "is_open_for_data_entry", label: "Input", defaultWidth: 70 },
];

const PeriodDimensionModule: React.FC<Props> = () => {
  const { periods, loading, error, reload, addPeriod, deletePeriod, editPeriod } =
    usePeriods();

  // --- tabs ---
  const [activeTab, setActiveTab] = useState<"hierarchy" | "table">("hierarchy");

  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [generateParams, setGenerateParams] = useState<GenerateParams>({
    fiscalYear: new Date().getFullYear(),
    fiscalYearStart: `${new Date().getFullYear()}-01-01`,
    grain: "MONTH",
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  // stato per expand / collapse dell'albero
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // stato per tabella (filtro FY + ricerca + paginazione)
  const fiscalYears = useMemo(
    () =>
      Array.from(new Set(periods.map((p) => p.fiscal_year)))
        .filter((fy) => fy != null)
        .sort((a, b) => a - b),
    [periods]
  );
  const [selectedFy, setSelectedFy] = useState<number | "all">("all");
  const [tableSearch, setTableSearch] = useState("");
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  // stato per drawer nuovo/modifica periodo
  const [isPeriodDrawerOpen, setIsPeriodDrawerOpen] = useState(false);
  const [editingPeriodId, setEditingPeriodId] = useState<string | null>(null);

  // stato visibilità colonne & larghezze
  const [columnVisibility, setColumnVisibility] = useState<Record<ColumnKey, boolean>>(
    () => {
      const initial: Record<ColumnKey, boolean> = {
        fiscal_year: true,
        code: true,
        name: true,
        grain: true,
        start_date: true,
        end_date: true,
        parent_code: true,
        is_leaf: true,
        is_open_for_data_entry: true,
      };
      return initial;
    }
  );

  const [columnWidths, setColumnWidths] = useState<Record<ColumnKey, number>>(() => {
    const initial: Record<ColumnKey, number> = {} as any;
    ALL_COLUMNS.forEach((c) => {
      initial[c.key] = c.defaultWidth;
    });
    return initial;
  });

  const [columnsMenuOpen, setColumnsMenuOpen] = useState(false);

  // ---------- Costruzione albero gerarchico ----------

  const treeRoots: TreeNode[] = useMemo(() => {
    if (!periods || periods.length === 0) return [];

    const byId = new Map<string, TreeNode>();
    const rootCandidates: TreeNode[] = [];

    periods.forEach((p) => {
      byId.set(p.id, { ...p, children: [] });
    });

    byId.forEach((node) => {
      if (node.parent_id && byId.has(node.parent_id)) {
        const parent = byId.get(node.parent_id)!;
        parent.children.push(node);
      } else {
        rootCandidates.push(node);
      }
    });

    const sortFn = (a: TreeNode, b: TreeNode) => {
      if (a.sort_order != null && b.sort_order != null) {
        if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      }
      if (a.start_date !== b.start_date) {
        return a.start_date.localeCompare(b.start_date);
      }
      return a.code.localeCompare(b.code);
    };

    const sortTree = (nodes: TreeNode[]) => {
      nodes.sort(sortFn);
      nodes.forEach((n) => sortTree(n.children));
    };

    sortTree(rootCandidates);

    // Mettiamo in cima i nodi YEAR
    rootCandidates.sort((a, b) => {
      if (a.grain === "YEAR" && b.grain !== "YEAR") return -1;
      if (a.grain !== "YEAR" && b.grain === "YEAR") return 1;
      return sortFn(a, b);
    });

    return rootCandidates;
  }, [periods]);

  // espandi di default i nodi root (fiscal year)
  useEffect(() => {
    if (treeRoots.length === 0) return;
    setExpandedIds((prev) => {
      const next = new Set(prev);
      treeRoots.forEach((root) => {
        if (!next.has(root.id)) next.add(root.id);
      });
      return next;
    });
  }, [treeRoots]);

  const toggleNode = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ---------- Elimina intero Fiscal Year ----------

  async function handleDeleteFiscalYear(root: TreeNode) {
    const confirmMsg = `Vuoi eliminare l'intero fiscal year ${root.code}? Verranno rimossi anche tutti i periodi figli (Quarter, Month, Day).`;
    if (typeof window !== "undefined" && !window.confirm(confirmMsg)) {
      return;
    }

    const ids: string[] = [];
    const visit = (n: TreeNode) => {
      ids.push(n.id);
      n.children.forEach(visit);
    };
    visit(root);

    const reversed = [...ids].reverse();
    for (const id of reversed) {
      await deletePeriod(id);
    }
  }

  // ---------- Gestione generazione periodi ----------

  async function handleGenerate(params: GenerateParams) {
    setGenerateError(null);
    setIsGenerating(true);
    try {
      const fy = params.fiscalYear;
      const start = new Date(params.fiscalYearStart);
      if (Number.isNaN(start.getTime())) {
        throw new Error("Data inizio anno fiscale non valida");
      }

      const yearCode = `FY${fy}`;
      const already = periods.some(
        (p) => p.grain === "YEAR" && p.code === yearCode
      );
      if (already) {
        throw new Error(
          `Esiste già un fiscal year con codice ${yearCode}. Eliminalo prima di rigenerarlo oppure scegli un altro anno.`
        );
      }

      const fyEnd = addDays(
        new Date(start.getFullYear() + 1, start.getMonth(), start.getDate()),
        -1
      );

      // 1) nodo YEAR
      const yearName = `Fiscal Year ${fy}`;

      const yearPeriod = await addPeriod({
        code: yearCode,
        name: yearName,
        description: `Anno fiscale ${fy}`,
        fiscal_year: fy,
        calendar_year: start.getFullYear(),
        start_date: toIsoDate(start),
        end_date: toIsoDate(fyEnd),
        grain: "YEAR",
        period_number_in_year: 1,
        level_order: 1,
        is_leaf: params.grain === "YEAR",
        parent_id: null,
        root_year_id: null,
        sort_order: 1,
        is_active: true,
        is_open_for_data_entry: params.grain === "YEAR",
        is_open_for_adjustments: true,
        is_locked_structure: false,
        calendar_type: "CALENDAR",
        granularity_profile_code: `FY${fy}_${params.grain}`,
        generated_by: "USER",
        generation_params_json: {
          grain: params.grain,
          fiscal_year_start: params.fiscalYearStart,
        },
      });

      if (params.grain === "YEAR") {
        return;
      }

      // funzione comune per i Quarter
      async function createQuarters(): Promise<DbPeriod[]> {
        const quarters: DbPeriod[] = [];
        let qStart = new Date(start);

        for (let i = 1; i <= 4; i++) {
          let qEnd = addDays(addMonths(qStart, 3), -1);
          if (qEnd > fyEnd) qEnd = new Date(fyEnd);

          const code = `FY${fy}-Q${i}`;
          const name = `Q${i} ${qStart.getFullYear()}`;

          const quarter = await addPeriod({
            code,
            name,
            description: `Quarter ${i} FY ${fy}`,
            fiscal_year: fy,
            calendar_year: qStart.getFullYear(),
            start_date: toIsoDate(qStart),
            end_date: toIsoDate(qEnd),
            grain: "QUARTER",
            period_number_in_year: i,
            level_order: 2,
            is_leaf: params.grain === "QUARTER",
            parent_id: yearPeriod.id,
            root_year_id: yearPeriod.id,
            sort_order: i,
            is_active: true,
            is_open_for_data_entry: params.grain === "QUARTER",
            is_open_for_adjustments: true,
            is_locked_structure: false,
            calendar_type: "CALENDAR",
            granularity_profile_code: `FY${fy}_QUARTER`,
            generated_by: "USER",
            generation_params_json: {
              parent_year_id: yearPeriod.id,
              index: i,
            },
          });

          quarters.push(quarter);

          qStart = addDays(qEnd, 1);
          if (qStart > fyEnd) break;
        }

        return quarters;
      }

      // QUARTER only: Year -> Quarter (leaf)
      if (params.grain === "QUARTER") {
        await createQuarters();
        return;
      }

      // MONTH: Year -> Quarter -> Month (leaf)
      if (params.grain === "MONTH") {
        const quarters = await createQuarters();

        let mStart = new Date(start);
        let idx = 1;

        while (mStart <= fyEnd) {
          let mEnd = addDays(addMonths(mStart, 1), -1);
          if (mEnd > fyEnd) mEnd = new Date(fyEnd);

          const monthsFromStart = idx - 1;
          const qIndex = Math.min(Math.floor(monthsFromStart / 3) + 1, 4);
          const quarterParent =
            quarters[qIndex - 1] ?? quarters[quarters.length - 1];

          const monthIndex = mStart.getMonth();
          const monthName = MONTH_NAMES[monthIndex] ?? "Mese";
          const code = `FY${fy}-M${String(idx).padStart(2, "0")}`;
          const name = `${monthName} ${mStart.getFullYear()}`;

          await addPeriod({
            code,
            name,
            description: `Mese ${idx} FY ${fy}`,
            fiscal_year: fy,
            calendar_year: mStart.getFullYear(),
            start_date: toIsoDate(mStart),
            end_date: toIsoDate(mEnd),
            grain: "MONTH",
            period_number_in_year: idx,
            level_order: 3,
            is_leaf: true,
            parent_id: quarterParent.id,
            root_year_id: yearPeriod.id,
            sort_order: idx,
            is_active: true,
            is_open_for_data_entry: true,
            is_open_for_adjustments: true,
            is_locked_structure: false,
            calendar_type: "CALENDAR",
            granularity_profile_code: `FY${fy}_MONTH`,
            generated_by: "USER",
            generation_params_json: {
              parent_year_id: yearPeriod.id,
              quarter_id: quarterParent.id,
              index: idx,
            },
          });

          idx++;
          mStart = addDays(mEnd, 1);
        }

        return;
      }

      // DAY: Year -> Quarter -> Month -> Day (leaf)
      if (params.grain === "DAY") {
        const quarters = await createQuarters();

        let monthGlobalIndex = 1;
        let mStartGlobal = new Date(start);

        // indice globale dei giorni nel FY (per avere codici univoci tipo FY2024-D001)
        let dayGlobalIndex = 1;

        while (mStartGlobal <= fyEnd) {
          let mEndGlobal = addDays(addMonths(mStartGlobal, 1), -1);
          if (mEndGlobal > fyEnd) mEndGlobal = new Date(fyEnd);

          const monthsFromStart = monthGlobalIndex - 1;
          const qIndex = Math.min(Math.floor(monthsFromStart / 3) + 1, 4);
          const quarterParent =
            quarters[qIndex - 1] ?? quarters[quarters.length - 1];

          const monthIndex = mStartGlobal.getMonth();
          const monthName = MONTH_NAMES[monthIndex] ?? "Mese";
          const monthCode = `FY${fy}-M${String(
            monthGlobalIndex
          ).padStart(2, "0")}`;
          const monthNameFull = `${monthName} ${mStartGlobal.getFullYear()}`;

          const monthPeriod = await addPeriod({
            code: monthCode,
            name: monthNameFull,
            description: `Mese ${monthGlobalIndex} FY ${fy}`,
            fiscal_year: fy,
            calendar_year: mStartGlobal.getFullYear(),
            start_date: toIsoDate(mStartGlobal),
            end_date: toIsoDate(mEndGlobal),
            grain: "MONTH",
            period_number_in_year: monthGlobalIndex,
            level_order: 3,
            is_leaf: false, // avrà figli DAY
            parent_id: quarterParent.id,
            root_year_id: yearPeriod.id,
            sort_order: monthGlobalIndex,
            is_active: true,
            is_open_for_data_entry: false, // dati solo sui DAY
            is_open_for_adjustments: true,
            is_locked_structure: false,
            calendar_type: "CALENDAR",
            granularity_profile_code: `FY${fy}_DAY`,
            generated_by: "USER",
            generation_params_json: {
              parent_year_id: yearPeriod.id,
              quarter_id: quarterParent.id,
              index: monthGlobalIndex,
            },
          });

          let d = new Date(mStartGlobal);
          let dayIndexInMonth = 1;

          // per ogni giorno del mese
          while (d <= mEndGlobal) {
            // 👇 codice nuovo: univoco per FY grazie a DXXX
            const code = `FY${fy}-D${String(dayGlobalIndex).padStart(3, "0")}`;
            const name = toIsoDate(d); // visualizzo comunque la data

            await addPeriod({
              code,
              name,
              description: `Giorno ${dayIndexInMonth} ${monthName} ${d.getFullYear()} FY ${fy}`,
              fiscal_year: fy,
              calendar_year: d.getFullYear(),
              start_date: toIsoDate(d),
              end_date: toIsoDate(d),
              grain: "DAY",
              period_number_in_year: dayGlobalIndex,
              level_order: 4,
              is_leaf: true,
              parent_id: monthPeriod.id,
              root_year_id: yearPeriod.id,
              sort_order: dayGlobalIndex,
              is_active: true,
              is_open_for_data_entry: true,
              is_open_for_adjustments: true,
              is_locked_structure: false,
              calendar_type: "CALENDAR",
              granularity_profile_code: `FY${fy}_DAY`,
              generated_by: "USER",
              generation_params_json: {
                parent_year_id: yearPeriod.id,
                quarter_id: quarterParent.id,
                month_id: monthPeriod.id,
                index_in_month: dayIndexInMonth,
                index_in_year: dayGlobalIndex,
              },
            });

            dayIndexInMonth++;
            dayGlobalIndex++;
            d = addDays(d, 1);
          }

          monthGlobalIndex++;
          mStartGlobal = addDays(mEndGlobal, 1);
        }
      }
    } catch (e: any) {
      console.error("Errore generazione periodi:", e);
      setGenerateError(e?.message ?? "Errore generazione periodi");
      return;
    } finally {
      setIsGenerating(false);
    }
  }

  // controllo FY già esistente sul click del bottone (feedback immediato)
  const handleOpenGenerate = () => {
    setGenerateError(null);
    const fy = generateParams.fiscalYear;
    const yearCode = `FY${fy}`;
    const already = periods.some(
      (p) => p.grain === "YEAR" && p.code === yearCode
    );
    if (already) {
      setGenerateError(
        `Esiste già un fiscal year con codice ${yearCode}. Elimina il FY oppure scegli un altro anno.`
      );
    }
    setIsGenerateOpen(true);
  };

  const handleCloseGenerate = () => {
    if (isGenerating) return;
    setIsGenerateOpen(false);
  };

  // ---------- UI albero ----------

  const renderNode = (node: TreeNode, depth = 0) => {
    const hasChildren = node.children.length > 0;
    const isExpanded = expandedIds.has(node.id);
    const indentPx = depth * 16;

    return (
      <div key={node.id}>
        <div
          className="flex items-start gap-2 py-1 pl-2"
          style={{ marginLeft: indentPx }}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggleNode(node.id)}
              className="mt-0.5 flex h-4 w-4 items-center justify-center rounded hover:bg-slate-800"
            >
              <span className="text-[10px] text-slate-300">
                {isExpanded ? "▾" : "▸"}
              </span>
            </button>
          ) : (
            <div className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-500" />
          )}

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-50">
                {node.code}
              </span>
              <span className="text-[10px] text-slate-400">{node.name}</span>
              <span className="rounded-full bg-slate-900/70 px-2 py-0.5 text-[10px] uppercase text-slate-400">
                {node.grain}
              </span>
              {node.is_leaf ? (
                <span className="text-[10px] text-emerald-400">LEAF</span>
              ) : (
                <span className="text-[10px] text-slate-500">PARENT</span>
              )}

              {node.grain === "YEAR" && (
                <button
                  type="button"
                  onClick={() => handleDeleteFiscalYear(node)}
                  className="rounded border border-rose-700 px-2 py-0.5 text-[10px] text-rose-300 hover:bg-rose-900/40"
                >
                  Elimina FY
                </button>
              )}
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500">
              {node.start_date} → {node.end_date} · FY {node.fiscal_year}
              {typeof node.period_number_in_year === "number" && (
                <> · #{node.period_number_in_year}</>
              )}
            </div>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="border-l border-slate-800">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  // ---------- Tabella: dati + colonne + paginazione ----------

  const rowsWithExtra = useMemo(() => {
    const byId = new Map<string, DbPeriod>();
    periods.forEach((p) => byId.set(p.id, p));

    return periods.map((p) => {
      const parent =
        p.parent_id && byId.has(p.parent_id) ? byId.get(p.parent_id)! : null;
      return {
        ...p,
        parent_code: parent?.code ?? "",
      };
    });
  }, [periods]);

  const filteredTableRows = useMemo(() => {
    let rows = rowsWithExtra;

    if (selectedFy !== "all") {
      rows = rows.filter((r) => r.fiscal_year === selectedFy);
    }

    if (tableSearch) {
      const q = tableSearch.toLowerCase();
      rows = rows.filter((r) =>
        `${r.code} ${r.name} ${r.grain} ${r.parent_code}`
          .toLowerCase()
          .includes(q)
      );
    }

    return rows.sort((a, b) => {
      if (a.fiscal_year !== b.fiscal_year) {
        return a.fiscal_year - b.fiscal_year;
      }
      if (a.start_date !== b.start_date) {
        return a.start_date.localeCompare(b.start_date);
      }
      return a.code.localeCompare(b.code);
    });
  }, [rowsWithExtra, selectedFy, tableSearch]);

  // reset pagina quando cambiano filtri
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedFy, tableSearch, pageSize]);

  const totalRows = filteredTableRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const currentPageSafe = Math.min(currentPage, totalPages);
  const startIndex = (currentPageSafe - 1) * pageSize;
  const pagedRows = filteredTableRows.slice(
    startIndex,
    startIndex + pageSize
  );

  const editingRow = editingPeriodId
    ? filteredTableRows.find((p) => p.id === editingPeriodId) ??
      periods.find((p) => p.id === editingPeriodId)
    : undefined;

  const openNewPeriod = () => {
    setEditingPeriodId(null);
    setIsPeriodDrawerOpen(true);
    setActiveTab("table");
  };

  const openEditPeriod = (id: string) => {
    setEditingPeriodId(id);
    setIsPeriodDrawerOpen(true);
    setActiveTab("table");
  };

  const closePeriodDrawer = () => {
    setIsPeriodDrawerOpen(false);
    setEditingPeriodId(null);
  };

  // ---------- Resize colonne ----------

  const onColumnResizeMouseDown = useCallback(
    (key: ColumnKey, e: ReactMouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();

      if (typeof window === "undefined") return;

      const startX = e.clientX;
      const startWidth = columnWidths[key] ?? 100;

      const handleMouseMove = (ev: MouseEvent) => {
        const delta = ev.clientX - startX;
        const newWidth = Math.max(60, startWidth + delta);
        setColumnWidths((prev) => ({
          ...prev,
          [key]: newWidth,
        }));
      };

      const handleMouseUp = () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };

      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    [columnWidths]
  );

  const toggleColumnVisibility = (key: ColumnKey) => {
    setColumnVisibility((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const visibleColumns = ALL_COLUMNS.filter((c) => columnVisibility[c.key]);

  // ---------- Render ----------

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-slate-50">
            Gestione Periodi (dimensione Period)
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Genera e gestisci la gerarchia Year / Quarter / Month / Day in
            funzione della granularità scelta per ciascun fiscal year. La
            struttura è disponibile sia come vista gerarchica che tabellare.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={reload}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-800"
          >
            Ricarica
          </button>

          <button
            type="button"
            onClick={handleOpenGenerate}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            Genera periodi…
          </button>
        </div>
      </div>

      {loading && (
        <p className="mt-4 text-xs text-slate-400">Caricamento periodi…</p>
      )}
      {error && (
        <p className="mt-2 text-xs text-rose-400">
          Errore nel caricamento dei periodi.
        </p>
      )}

      {/* Contenitore con Tabs + pannello a dimensione fissa */}
      <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/60">
        {/* Tab header */}
        <div className="flex border-b border-slate-800 text-[11px]">
          <button
            type="button"
            onClick={() => setActiveTab("hierarchy")}
            className={`px-4 py-2 ${
              activeTab === "hierarchy"
                ? "border-b-2 border-emerald-500 bg-slate-900 text-slate-50"
                : "text-slate-400 hover:bg-slate-900/50"
            }`}
          >
            Vista gerarchica
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("table")}
            className={`px-4 py-2 ${
              activeTab === "table"
                ? "border-b-2 border-emerald-500 bg-slate-900 text-slate-50"
                : "text-slate-400 hover:bg-slate-900/50"
            }`}
          >
            Vista tabellare
          </button>
        </div>

        {/* Contenuto tab con altezza fissa; scroll interno alle sezioni */}
        <div className="h-[480px] overflow-hidden">
          {activeTab === "hierarchy" ? (
            <div className="h-full overflow-y-auto p-4">
              <div className="mb-2 text-[11px] font-semibold text-slate-300">
                Struttura gerarchica
              </div>
              {treeRoots.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Nessun periodo definito. Usa il pulsante{" "}
                  <span className="font-semibold text-slate-200">
                    &quot;Genera periodi…&quot;
                  </span>{" "}
                  per creare automaticamente la gerarchia per un anno fiscale.
                </p>
              ) : (
                <div className="space-y-2">
                  {treeRoots.map((root) => renderNode(root))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-full flex-col p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold text-slate-300">
                    Elenco periodi
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Vista tabellare filtrabile per Fiscal Year, con colonne
                    resizzabili, selezionabili e paginazione.
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedFy === "all" ? "all" : String(selectedFy)}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === "all") setSelectedFy("all");
                      else setSelectedFy(Number(v));
                    }}
                    className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
                  >
                    <option value="all">Tutti i FY</option>
                    {fiscalYears.map((fy) => (
                      <option key={fy} value={fy}>
                        FY {fy}
                      </option>
                    ))}
                  </select>

                  <input
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    placeholder="Cerca codice/nome…"
                    className="w-36 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500"
                  />

                  {/* Menu Colonne */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setColumnsMenuOpen((v) => !v)}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-[11px] text-slate-100 hover:bg-slate-900"
                    >
                      Colonne
                    </button>
                    {columnsMenuOpen && (
                      <div className="absolute right-0 z-20 mt-1 w-52 rounded-xl border border-slate-800 bg-slate-950 p-2 shadow-lg">
                        <div className="mb-1 text-[10px] font-semibold uppercase text-slate-400">
                          Campi visibili
                        </div>
                        <div className="max-h-64 space-y-1 overflow-y-auto">
                          {ALL_COLUMNS.map((col) => (
                            <label
                              key={col.key}
                              className="flex items-center justify-between gap-2 rounded-md px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-900"
                            >
                              <span>{col.label}</span>
                              <input
                                type="checkbox"
                                className="h-3 w-3 rounded border-slate-600 bg-slate-950"
                                checked={columnVisibility[col.key]}
                                onChange={() => toggleColumnVisibility(col.key)}
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={openNewPeriod}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-500"
                  >
                    Nuovo periodo
                  </button>
                </div>
              </div>

              {/* controlli paginazione */}
              <div className="mb-2 flex items-center justify-between text-[11px] text-slate-300">
                <div className="flex items-center gap-2">
                  <span>Elementi per pagina:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-[11px]"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span>
                    {totalRows === 0
                      ? "0"
                      : `${startIndex + 1}–${Math.min(
                          startIndex + pageSize,
                          totalRows
                        )}`}{" "}
                    di {totalRows}
                  </span>
                  <button
                    type="button"
                    disabled={currentPageSafe <= 1}
                    onClick={() =>
                      setCurrentPage((p) => Math.max(1, p - 1))
                    }
                    className="rounded-md border border-slate-700 px-2 py-1 disabled:opacity-40"
                  >
                    ‹
                  </button>
                  <span>
                    {currentPageSafe}/{totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPageSafe >= totalPages}
                    onClick={() =>
                      setCurrentPage((p) =>
                        Math.min(totalPages, p + 1)
                      )
                    }
                    className="rounded-md border border-slate-700 px-2 py-1 disabled:opacity-40"
                  >
                    ›
                  </button>
                </div>
              </div>

              {/* contenitore tabella: header sticky + scroll */}
              <div className="flex-1 overflow-auto rounded-xl border border-slate-800 bg-slate-950/80">
                <div className="min-h-0 overflow-x-auto">
                  <table className="min-w-full text-left text-xs text-slate-100">
                    <thead className="sticky top-0 z-10 border-b border-slate-800 bg-slate-900/90 backdrop-blur">
                      <tr>
                        {visibleColumns.map((col) => {
                          const width =
                            columnWidths[col.key] ?? col.defaultWidth;
                          return (
                            <th
                              key={col.key}
                              className="relative border-r border-slate-800 px-1 py-2 text-[11px] font-semibold text-slate-200"
                              style={{ width, minWidth: 50 }}
                            >
                              <div className="flex h-full items-center justify-between">
                                <span>{col.label}</span>
                                <div
                                  className="ml-1 h-5 w-1.5 cursor-col-resize select-none rounded-full hover:bg-slate-500/60"
                                  onMouseDown={(e) =>
                                    onColumnResizeMouseDown(col.key, e)
                                  }
                                />
                              </div>
                            </th>
                          );
                        })}
                        <th className="px-3 py-2 text-right text-[11px] font-semibold text-slate-200">
                          Azioni
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedRows.length === 0 && (
                        <tr>
                          <td
                            colSpan={visibleColumns.length + 1}
                            className="px-3 py-6 text-center text-slate-500"
                          >
                            Nessun periodo trovato per i filtri impostati.
                          </td>
                        </tr>
                      )}

                      {pagedRows.map((p) => (
                        <tr
                          key={p.id}
                          className="border-b border-slate-900/70 hover:bg-slate-900/60"
                        >
                          {visibleColumns.map((col) => {
                            const width =
                              columnWidths[col.key] ?? col.defaultWidth;
                            let content: React.ReactNode = null;

                            switch (col.key) {
                              case "fiscal_year":
                                content = p.fiscal_year;
                                break;
                              case "code":
                                content = (
                                  <span className="font-mono text-[11px]">
                                    {p.code}
                                  </span>
                                );
                                break;
                              case "name":
                                content = p.name;
                                break;
                              case "grain":
                                content = p.grain;
                                break;
                              case "start_date":
                                content = p.start_date ?? "-";
                                break;
                              case "end_date":
                                content = p.end_date ?? "-";
                                break;
                              case "parent_code":
                                content = p.parent_code || p.parent_id || "-";
                                break;
                              case "is_leaf":
                                content = (
                                  <span
                                    className={`inline-flex h-3 w-3 rounded-full ${
                                      p.is_leaf
                                        ? "bg-emerald-500"
                                        : "bg-slate-600"
                                    }`}
                                  />
                                );
                                break;
                              case "is_open_for_data_entry":
                                content = (
                                  <span
                                    className={`inline-flex h-3 w-3 rounded-full ${
                                      p.is_open_for_data_entry
                                        ? "bg-indigo-500"
                                        : "bg-slate-600"
                                    }`}
                                  />
                                );
                                break;
                              default:
                                content = "";
                            }

                            const alignCenter =
                              col.key === "is_leaf" ||
                              col.key === "is_open_for_data_entry";

                            return (
                              <td
                                key={col.key}
                                className={`px-3 py-1.5 ${
                                  alignCenter ? "text-center" : ""
                                }`}
                                style={{ width }}
                              >
                                {content}
                              </td>
                            );
                          })}
                          <td className="px-3 py-1.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-100 hover:bg-slate-900"
                                onClick={() => openEditPeriod(p.id)}
                              >
                                Modifica
                              </button>
                              <button
                                type="button"
                                className="rounded-lg border border-rose-700/70 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-900/40"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Confermi l'eliminazione del periodo ${p.code}?`
                                    )
                                  ) {
                                    void deletePeriod(p.id);
                                  }
                                }}
                              >
                                Elimina
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Drawer generazione periodi */}
      <SideDrawer
        open={isGenerateOpen}
        onClose={handleCloseGenerate}
        badge="Period"
        title="Genera periodi"
        subtitle="Imposta anno fiscale e granularità"
        widthClass="max-w-lg"
      >
        <form
          className="space-y-4 text-xs text-slate-200"
          onSubmit={async (e) => {
            e.preventDefault();
            await handleGenerate(generateParams);
            if (!generateError) {
              setIsGenerateOpen(false);
            }
          }}
        >
          <div className="space-y-1">
            <label className="block text-[11px] text-slate-400">
              Fiscal Year
            </label>
            <input
              type="number"
              value={generateParams.fiscalYear}
              onChange={(e) =>
                setGenerateParams((prev) => ({
                  ...prev,
                  fiscalYear:
                    Number(e.target.value) || new Date().getFullYear(),
                }))
              }
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] text-slate-400">
              Data inizio anno fiscale
            </label>
            <input
              type="date"
              value={generateParams.fiscalYearStart}
              onChange={(e) =>
                setGenerateParams((prev) => ({
                  ...prev,
                  fiscalYearStart: e.target.value,
                }))
              }
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
            />
            <p className="mt-1 text-[10px] text-slate-500">
              La fine dell&apos;anno fiscale viene calcolata automaticamente
              come +1 anno meno 1 giorno.
            </p>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] text-slate-400">
              Granularità elementare
            </label>
            <select
              value={generateParams.grain}
              onChange={(e) =>
                setGenerateParams((prev) => ({
                  ...prev,
                  grain: e.target.value as PeriodGrain,
                }))
              }
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
            >
              <option value="YEAR">Year</option>
              <option value="QUARTER">Quarter</option>
              <option value="MONTH">Month</option>
              <option value="DAY">Day</option>
            </select>
            <p className="mt-1 text-[10px] text-slate-500">
              YEAR → solo nodo anno. QUARTER → Year &gt; Quarter. MONTH →
              Year &gt; Quarter &gt; Month. DAY → Year &gt; Quarter &gt; Month
              &gt; Day.
            </p>
          </div>

          {generateError && (
            <p className="text-[11px] text-rose-400">{generateError}</p>
          )}

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={handleCloseGenerate}
              disabled={isGenerating}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-900 disabled:opacity-50"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {isGenerating ? "Generazione…" : "Genera"}
            </button>
          </div>
        </form>
      </SideDrawer>

      {/* Drawer nuovo / modifica periodo */}
      <SideDrawer
        open={isPeriodDrawerOpen}
        onClose={closePeriodDrawer}
        badge="Period"
        title={editingRow ? "Modifica periodo" : "Nuovo periodo"}
        subtitle={
          editingRow
            ? `${editingRow.code} · FY ${editingRow.fiscal_year}`
            : undefined
        }
        widthClass="max-w-xl"
      >
        <PeriodForm
          allPeriods={periods}
          initialValue={
            editingRow
              ? {
                  id: editingRow.id,
                  code: editingRow.code ?? "",
                  name: editingRow.name ?? "",
                  fiscalYear: String(editingRow.fiscal_year ?? ""),
                  grain: editingRow.grain ?? "MONTH",
                  startDate: editingRow.start_date ?? "",
                  endDate: editingRow.end_date ?? "",
                  parentId: editingRow.parent_id ?? "",
                  isLeaf: !!editingRow.is_leaf,
                  isOpenForInput: !!editingRow.is_open_for_data_entry,
                }
              : {
                  id: undefined,
                  code: "",
                  name: "",
                  fiscalYear:
                    selectedFy === "all" ? "" : String(selectedFy ?? ""),
                  grain: "MONTH",
                  startDate: "",
                  endDate: "",
                  parentId: "",
                  isLeaf: true,
                  isOpenForInput: true,
                }
          }
          onSubmit={async (val) => {
            const payload: Partial<DbPeriod> = {
              code: val.code,
              name: val.name,
              fiscal_year: Number(val.fiscalYear),
              grain: val.grain,
              start_date: val.startDate || null,
              end_date: val.endDate || null,
              parent_id: val.parentId || null,
              is_leaf: val.isLeaf,
              is_open_for_data_entry: val.isOpenForInput,
            };

            if (editingRow) {
              await editPeriod({
                id: editingRow.id,
                ...(payload as any),
              });
            } else {
              await addPeriod({
                ...(payload as any),
                description: "",
                calendar_year: payload.fiscal_year,
                level_order: 1,
                is_active: true,
                is_open_for_adjustments: true,
                is_locked_structure: false,
                calendar_type: "CALENDAR",
                granularity_profile_code: null,
                generated_by: "USER",
                generation_params_json: null,
                root_year_id: null,
                sort_order: null,
              });
            }

            closePeriodDrawer();
          }}
          onCancel={closePeriodDrawer}
        />
      </SideDrawer>
    </>
  );
};

export default PeriodDimensionModule;

// ---------- PeriodForm ----------

type PeriodFormValue = {
  id?: string;
  code: string;
  name: string;
  fiscalYear: string;
  grain: "YEAR" | "QUARTER" | "MONTH" | "DAY";
  startDate: string;
  endDate: string;
  parentId: string;
  isLeaf: boolean;
  isOpenForInput: boolean;
};

type PeriodFormProps = {
  allPeriods: DbPeriod[];
  initialValue: PeriodFormValue;
  onSubmit: (val: PeriodFormValue) => Promise<void> | void;
  onCancel: () => void;
};

const PeriodForm: React.FC<PeriodFormProps> = ({
  allPeriods,
  initialValue,
  onSubmit,
  onCancel,
}) => {
  const [form, setForm] = useState<PeriodFormValue>(initialValue);
  const [submitting, setSubmitting] = useState(false);

  // riallinea quando cambia il periodo in editing
  useEffect(() => {
    setForm(initialValue);
  }, [initialValue.id]);

  const parentsOptions = useMemo(
    () =>
      allPeriods.filter(
        (p) =>
          p.id !== form.id &&
          (!form.fiscalYear || p.fiscal_year === Number(form.fiscalYear))
      ),
    [allPeriods, form.id, form.fiscalYear]
  );

  const handleChange = (
    field: keyof PeriodFormValue,
    value: string | boolean
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code || !form.fiscalYear) {
      alert("Codice e Fiscal Year sono obbligatori.");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(form);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 border-t border-slate-800 pt-3 text-xs text-slate-100"
    >
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="mb-1 block text-[11px] text-slate-400">
            Codice *
          </label>
          <input
            value={form.code}
            onChange={(e) => handleChange("code", e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
          />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-[11px] text-slate-400">
            Nome
          </label>
          <input
            value={form.name}
            onChange={(e) => handleChange("name", e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
          />
        </div>
      </div>

      <div className="flex gap-3">
        <div className="w-28">
          <label className="mb-1 block text-[11px] text-slate-400">
            Fiscal Year *
          </label>
          <input
            type="number"
            value={form.fiscalYear}
            onChange={(e) => handleChange("fiscalYear", e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
          />
        </div>

        <div className="w-32">
          <label className="mb-1 block text-[11px] text-slate-400">
            Grain
          </label>
          <select
            value={form.grain}
            onChange={(e) =>
              handleChange("grain", e.target.value as PeriodFormValue["grain"])
            }
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
          >
            <option value="YEAR">Year</option>
            <option value="QUARTER">Quarter</option>
            <option value="MONTH">Month</option>
            <option value="DAY">Day</option>
          </select>
        </div>

        <div className="flex-1">
          <label className="mb-1 block text-[11px] text-slate-400">
            Parent
          </label>
          <select
            value={form.parentId}
            onChange={(e) => handleChange("parentId", e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
          >
            <option value="">(nessun parent)</option>
            {parentsOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · FY {p.fiscal_year}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-3">
        <div className="flex-1">
          <label className="mb-1 block text-[11px] text-slate-400">
            Data inizio
          </label>
          <input
            type="date"
            value={form.startDate}
            onChange={(e) => handleChange("startDate", e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
          />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-[11px] text-slate-400">
            Data fine
          </label>
          <input
            type="date"
            value={form.endDate}
            onChange={(e) => handleChange("endDate", e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
          />
        </div>
      </div>

      <div className="mt-1 flex gap-4">
        <label className="inline-flex items-center gap-2 text-[11px] text-slate-300">
          <input
            type="checkbox"
            checked={form.isLeaf}
            onChange={(e) => handleChange("isLeaf", e.target.checked)}
            className="h-3 w-3 rounded border-slate-600 bg-slate-950"
          />
          Leaf (periodo elementare)
        </label>

        <label className="inline-flex items-center gap-2 text-[11px] text-slate-300">
          <input
            type="checkbox"
            checked={form.isOpenForInput}
            onChange={(e) => handleChange("isOpenForInput", e.target.checked)}
            className="h-3 w-3 rounded border-slate-600 bg-slate-950"
          />
          Abilitato all&apos;input dati
        </label>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          className="rounded-xl border border-slate-700 px-3 py-1.5 text-[11px] text-slate-100 hover:bg-slate-900"
          onClick={onCancel}
          disabled={submitting}
        >
          Annulla
        </button>
        <button
          type="submit"
          className="rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
          disabled={submitting}
        >
          {submitting ? "Salvataggio..." : "Salva"}
        </button>
      </div>
    </form>
  );
};
