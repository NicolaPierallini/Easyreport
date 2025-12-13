"use client";

import React, {
  useMemo,
  useState,
  useEffect,
  useCallback,
} from "react";

type SortDirection = "asc" | "desc";

type ColumnDef = {
  /** ID univoco colonna (usato per visibility, resize, ecc.) */
  key: string;
  /** Etichetta in header */
  label: string;
  /** Campo del row su cui leggere il valore (default = key) */
  field?: string;
  /** Colonna ordinabile? */
  sortable?: boolean;
  /** Colonna filtrabile? (default true) */
  filterable?: boolean;
  /** Tipo per l’ordinamento / render di default */
  type?: "string" | "number" | "status" | "date";
  /** Visibile di default? (default true) */
  defaultVisible?: boolean;
};

type Props = {
  /** Righe grezze (es. Supabase rows) */
  rows: any[];
  /** Definizione colonne */
  columns: ColumnDef[];
  /** Callback per click su "Modifica" */
  onEdit?: (id: string) => void;
  /** Chiave che cambia quando cambiano i filtri (per resettare pagina) */
  filterKey?: string;
};

const GenericTable: React.FC<Props> = ({
  rows,
  columns = [],         // 👈 default: mai undefined
  onEdit,
  filterKey,
}) => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>(
    {}
  );

  const [visibleColumns, setVisibleColumns] = useState<string[]>(() =>
    columns
      .filter((c) => c.defaultVisible !== false)
      .map((c) => c.key)
  );
  const [showColumnPicker, setShowColumnPicker] = useState(false);

  const [columnWidths, setColumnWidths] = useState<
    Partial<Record<string, number>>
  >({});
  const [resizing, setResizing] = useState<{
    key: string;
    startX: number;
    startWidth: number;
  } | null>(null);

  useEffect(() => {
    setPage(1);
  }, [filterKey]);

  // reset pagina quando cambiano i filtri di colonna
  useEffect(() => {
    setPage(1);
  }, [columnFilters]);

  // se cambiano le colonne dall'esterno, aggiorna visibleColumns se serve
  useEffect(() => {
    setVisibleColumns((prev) => {
      if (!prev.length) {
        return columns
          .filter((c) => c.defaultVisible !== false)
          .map((c) => c.key);
      }
      const knownKeys = new Set(columns.map((c) => c.key));
      return prev.filter((k) => knownKeys.has(k));
    });
  }, [columns]);

  const toggleColumn = (key: string) => {
    setVisibleColumns((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleResizeMouseDown = useCallback(
    (e: React.MouseEvent<HTMLSpanElement>, key: string) => {
      e.preventDefault();
      e.stopPropagation();
      const th = e.currentTarget.closest("th") as HTMLTableCellElement | null;
      const startWidth = th?.offsetWidth ?? 140;
      setResizing({
        key,
        startX: e.clientX,
        startWidth,
      });
    },
    []
  );

  useEffect(() => {
    if (!resizing) return;

    const onMouseMove = (e: MouseEvent) => {
      const delta = e.clientX - resizing.startX;
      const newWidth = Math.max(80, resizing.startWidth + delta);
      setColumnWidths((prev) => ({
        ...prev,
        [resizing.key]: newWidth,
      }));
    };

    const onMouseUp = () => {
      setResizing(null);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [resizing]);

  const colMap = useMemo(() => {
    const m = new Map<string, ColumnDef>();
    columns.forEach((c) => m.set(c.key, c));
    return m;
  }, [columns]);

  const handleSortClick = (col: ColumnDef) => {
    if (!col.sortable) return;
    const field = col.field ?? col.key;

    setSortField((prevField) => {
      if (prevField === field) {
        setSortDirection((prevDir) =>
          prevDir === "asc" ? "desc" : "asc"
        );
        return prevField;
      } else {
        setSortDirection("asc");
        return field;
      }
    });
    setPage(1);
  };

  const handleFilterChange = (key: string, value: string) => {
    setColumnFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const filteredRows = useMemo(() => {
    const active = Object.entries(columnFilters).filter(
      ([, v]) => v && v.trim()
    );
    if (!active.length) return rows;

    return rows.filter((row) =>
      active.every(([key, needle]) => {
        const col = columns.find((c) => c.key === key);
        if (!col) return true;
        const field = col.field ?? col.key;
        const raw = (row as any)[field];
        if (raw === null || raw === undefined) return false;
        return String(raw).toLowerCase().includes(needle.toLowerCase());
      })
    );
  }, [rows, columnFilters, columns]);

  const sortedRows = useMemo(() => {
    if (!sortField) return filteredRows;

    const colForSort = columns.find(
      (c) => (c.field ?? c.key) === sortField
    );

    return [...filteredRows].sort((a, b) => {
      const va = (a as any)[sortField];
      const vb = (b as any)[sortField];

      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;

      let cmp = 0;
      const type = colForSort?.type ?? "string";

      if (type === "number") {
        const na = Number(va);
        const nb = Number(vb);
        cmp = na === nb ? 0 : na < nb ? -1 : 1;
      } else if (type === "status") {
        const normalize = (v: any) => {
          if (typeof v === "boolean") return v ? 0 : 1;
          const s = String(v).toUpperCase();
          return s === "ACTIVE" ? 0 : 1;
        };
        cmp = normalize(va) - normalize(vb);
      } else if (type === "date") {
        const da = new Date(va);
        const db = new Date(vb);
        cmp = da.getTime() === db.getTime() ? 0 : da < db ? -1 : 1;
      } else {
        const sa = String(va).toLowerCase();
        const sb = String(vb).toLowerCase();
        if (sa < sb) cmp = -1;
        else if (sa > sb) cmp = 1;
        else cmp = 0;
      }

      return sortDirection === "asc" ? cmp : -cmp;
    });
  }, [filteredRows, sortField, sortDirection, columns]);

  const totalRows = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const pagedRows = sortedRows.slice(start, start + pageSize);

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = Number(e.target.value) || 10;
    setPageSize(value);
    setPage(1);
  };

  const renderSortIcon = (fieldForCol: string) => {
    if (sortField !== fieldForCol) return null;
    return (
      <span className="ml-1 text-[10px]">
        {sortDirection === "asc" ? "▲" : "▼"}
      </span>
    );
  };

  const visibleColumnDefs = columns.filter((c) =>
    visibleColumns.includes(c.key)
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/80">
      {/* Barra superiore per gestione colonne */}
      <div className="flex justify-end border-b border-slate-800 px-4 py-2">
        <div className="relative text-[11px]">
          <button
            type="button"
            className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs text-slate-100 hover:bg-slate-900"
            onClick={() => setShowColumnPicker((v) => !v)}
          >
            Colonne
          </button>
          {showColumnPicker && (
            <div className="absolute right-0 z-30 mt-2 w-64 rounded-xl border border-slate-800 bg-slate-950 p-3 text-[11px] text-slate-200 shadow-xl">
              <p className="mb-2 font-medium text-slate-300">
                Colonne visibili
              </p>
              <div className="max-h-60 space-y-1 overflow-y-auto pr-1">
                {columns.map((col) => (
                  <label
                    key={col.key}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="truncate">{col.label}</span>
                    <input
                      type="checkbox"
                      className="h-3 w-3"
                      checked={visibleColumns.includes(col.key)}
                      onChange={() => toggleColumn(col.key)}
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Contenitore scrollabile */}
      <div className="max-h-[420px] overflow-x-auto overflow-y-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/95 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              {visibleColumnDefs.map((col) => {
                const fieldForCol = col.field ?? col.key;
                const isSortable = col.sortable;
                const filterValue = columnFilters[col.key] ?? "";

                return (
                  <th
                    key={col.key}
                    className="relative px-4 py-3"
                    style={{
                      width: columnWidths[col.key] ?? undefined,
                    }}
                  >
                    {isSortable ? (
                      <button
                        type="button"
                        className="inline-flex items-center text-xs font-medium text-slate-300 hover:text-slate-100"
                        onClick={() => handleSortClick(col)}
                      >
                        {col.label}
                        {renderSortIcon(fieldForCol)}
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-slate-300">
                        {col.label}
                      </span>
                    )}

                    {col.filterable !== false && (
                      <div className="mt-1">
                        <input
                          value={filterValue}
                          onChange={(e) =>
                            handleFilterChange(col.key, e.target.value)
                          }
                          placeholder="Filtra..."
                          className="w-full rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500"
                        />
                      </div>
                    )}

                    <span
                      className="absolute right-0 top-0 h-full w-2 cursor-col-resize bg-transparent"
                      onMouseDown={(e) =>
                        handleResizeMouseDown(e, col.key)
                      }
                    />
                  </th>
                );
              })}
              <th className="px-4 py-3 text-right text-xs font-medium text-slate-300">
                Azioni
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-xs">
            {pagedRows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-900/70">
                {visibleColumnDefs.map((col) => {
                  const field = col.field ?? col.key;
                  const rawValue = (row as any)[field];

                  let content: React.ReactNode = null;

                  if (col.type === "status") {
                    const isActive =
                      typeof rawValue === "boolean"
                        ? rawValue
                        : String(rawValue).toUpperCase() === "ACTIVE";

                    content = (
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          isActive
                            ? "bg-emerald-500/10 text-emerald-300"
                            : "bg-slate-700/40 text-slate-300"
                        }`}
                      >
                        {isActive ? "Attivo" : "Inattivo"}
                      </span>
                    );
                  } else if (col.type === "number") {
                    content =
                      rawValue === null || rawValue === undefined
                        ? "-"
                        : Number(rawValue).toLocaleString("it-IT", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          });
                  } else if (col.type === "date") {
                    if (!rawValue) {
                      content = "-";
                    } else {
                      const d = new Date(rawValue);
                      content = isNaN(d.getTime())
                        ? String(rawValue)
                        : d.toLocaleDateString("it-IT");
                    }
                  } else {
                    content =
                      rawValue === null || rawValue === undefined
                        ? "-"
                        : String(rawValue);
                  }

                  return (
                    <td
                      key={col.key}
                      className={`px-4 py-2 ${
                        col.type === "number"
                          ? "text-right text-slate-100"
                          : "text-slate-100"
                      }`}
                      style={{
                        width: columnWidths[col.key] ?? undefined,
                      }}
                    >
                      {content}
                    </td>
                  );
                })}

                <td className="px-4 py-2 text-right">
                  {onEdit && (
                    <button
                      className="text-[11px] text-indigo-400 hover:underline"
                      onClick={() => onEdit((row as any).id)}
                    >
                      Modifica
                    </button>
                  )}
                </td>
              </tr>
            ))}

            {pagedRows.length === 0 && (
              <tr>
                <td
                  colSpan={visibleColumnDefs.length + 1}
                  className="px-4 py-6 text-center text-xs text-slate-500"
                >
                  Nessun elemento trovato per il filtro corrente.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer paginazione */}
      <div className="flex flex-col gap-2 border-t border-slate-800 px-4 py-3 text-[11px] text-slate-400 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2">
          <span>Mostra</span>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span>righe per pagina</span>
        </div>
        <div className="flex items-center justify-between gap-3 md:justify-end">
          <span>
            Pagina {currentPage} di {totalPages} · {totalRows} righe
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-700 px-2 py-1 disabled:opacity-40"
            >
              ←
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() =>
                setPage((p) => Math.min(totalPages, p + 1))
              }
              className="rounded-lg border border-slate-700 px-2 py-1 disabled:opacity-40"
            >
              →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GenericTable;
