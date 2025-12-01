"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  DIMENSIONS, // non usato direttamente, ma ok se serve in futuro
  getDimensionConfig,
} from "../dimensions-config";

// Legal Entity
import {
  LegalEntityForm,
  MOCK_LEGAL_ENTITIES,
  LegalEntity,
} from "../legal-entity";

// Account (Piano dei Conti)
import {
  AccountForm,
  MOCK_ACCOUNTS,
  Account,
} from "../account";

type Status = "ACTIVE" | "INACTIVE";

type GenericRow = {
  id: string;
  code: string;
  name: string;
  status: Status;
  description?: string;
};

// colonne gestibili per Account
type AccountColumnKey =
  | "code"
  | "name"
  | "accountType"
  | "normalSign"
  | "reportGroup"
  | "isPosting"
  | "isCalculated"
  | "description"
  | "level";

const ACCOUNT_COLUMN_DEFS: { key: AccountColumnKey; label: string }[] = [
  { key: "code", label: "Codice" },
  { key: "name", label: "Nome" },
  { key: "accountType", label: "Tipo conto" },
  { key: "normalSign", label: "Segno" },
  { key: "reportGroup", label: "Report group" },
  { key: "isPosting", label: "Movimento/Totale" },
  { key: "isCalculated", label: "Calcolato" },
  { key: "description", label: "Descrizione" },
  { key: "level", label: "Livello" },
];

type SortDirection = "asc" | "desc";
type AccountSortKey = AccountColumnKey;
type DefaultSortKey = "code" | "name" | "description" | "status";

type AccountTypeFilter = "ALL" | "BS" | "PL" | "STATISTICAL" | "OFF_BALANCE";
type NormalSignFilter = "ALL" | "DEBIT" | "CREDIT";
type PostingFilter = "ALL" | "MOVEMENT" | "TOTAL";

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

  // solo per Account: gestione colonne visibili
  const [visibleAccountColumns, setVisibleAccountColumns] =
    useState<AccountColumnKey[]>([
      "code",
      "name",
      "accountType",
      "normalSign",
      "reportGroup",
      "isPosting",
      "level", // livello visibile di default
    ]);
  const [showColumnPicker, setShowColumnPicker] = useState(false);

  // ordinamento
  const [accountSort, setAccountSort] = useState<{
    field: AccountSortKey;
    direction: SortDirection;
  }>({
    field: "code",
    direction: "asc",
  });

  const [defaultSort, setDefaultSort] = useState<{
    field: DefaultSortKey;
    direction: SortDirection;
  }>({
    field: "code",
    direction: "asc",
  });

  // paginazione
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // nodi collassati dell’albero (per Account), identificati dal code
  const [collapsedCodes, setCollapsedCodes] = useState<Set<string>>(new Set());

  // filtri di colonna per Account
  const [accountTypeFilter, setAccountTypeFilter] =
    useState<AccountTypeFilter>("ALL");
  const [normalSignFilter, setNormalSignFilter] =
    useState<NormalSignFilter>("ALL");
  const [postingFilter, setPostingFilter] = useState<PostingFilter>("ALL");
  const [reportGroupFilter, setReportGroupFilter] = useState("");

  // larghezza colonne Account (ridimensionabili)
  const [accountColumnWidths, setAccountColumnWidths] = useState<
    Partial<Record<AccountColumnKey, number>>
  >({});
  const [resizing, setResizing] = useState<{
    key: AccountColumnKey;
    startX: number;
    startWidth: number;
  } | null>(null);

  const isLegalEntity = dimConfig?.key === "legal-entity";
  const isAccount = dimConfig?.key === "account";

  const toggleAccountColumn = (key: AccountColumnKey) => {
    setVisibleAccountColumns((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleAccountSortClick = (field: AccountSortKey) => {
    setAccountSort((prev) =>
      prev.field === field
        ? { field, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { field, direction: "asc" }
    );
    setPage(1);
  };

  const handleDefaultSortClick = (field: DefaultSortKey) => {
    setDefaultSort((prev) =>
      prev.field === field
        ? { field, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { field, direction: "asc" }
    );
    setPage(1);
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = Number(e.target.value) || 10;
    setPageSize(value);
    setPage(1);
  };

  const toggleCollapse = (code: string) => {
    setCollapsedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const handleResizeMouseDown = (
    e: React.MouseEvent<HTMLSpanElement>,
    key: AccountColumnKey
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const th = e.currentTarget.closest("th") as HTMLTableCellElement | null;
    const startWidth = th?.offsetWidth ?? 140;
    setResizing({
      key,
      startX: e.clientX,
      startWidth,
    });
  };

  // gestione resize colonne
  useEffect(() => {
    if (!resizing) return;

    const onMouseMove = (e: MouseEvent) => {
      const delta = e.clientX - resizing.startX;
      const newWidth = Math.max(80, resizing.startWidth + delta);
      setAccountColumnWidths((prev) => ({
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

  // Chiudi drawer con ESC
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

  // reset pagina quando cambia dimensione / filtro / page size / search
  useEffect(() => {
    setPage(1);
  }, [
    dimensionKey,
    search,
    pageSize,
    accountTypeFilter,
    normalSignFilter,
    postingFilter,
    reportGroupFilter,
  ]);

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

  // MOCK DATA: Legal Entity / Account / default
  const mockData = useMemo(() => {
    if (isLegalEntity) {
      return MOCK_LEGAL_ENTITIES as (LegalEntity & GenericRow)[];
    }

    if (isAccount) {
      return MOCK_ACCOUNTS as (Account & GenericRow)[];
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
  }, [dimConfig, isLegalEntity, isAccount]);

  // Gerarchia Account: code -> parentCode, code -> children, id -> livello
  const accountHierarchy = useMemo(() => {
    if (!isAccount) {
      return {
        codeToParent: new Map<string, string | undefined>(),
        childrenByCode: new Map<string, string[]>(),
        idToLevel: {} as Record<string, number>,
      };
    }

    const codeToParent = new Map<string, string | undefined>();
    const childrenByCode = new Map<string, string[]>();

    MOCK_ACCOUNTS.forEach((acc) => {
      codeToParent.set(acc.code, acc.parentCode);
      if (acc.parentCode) {
        const arr = childrenByCode.get(acc.parentCode) ?? [];
        arr.push(acc.code);
        childrenByCode.set(acc.parentCode, arr);
      }
    });

    const cache = new Map<string, number>();

    const getLevel = (code: string, depth = 0): number => {
      if (cache.has(code)) return cache.get(code)!;
      if (depth > 10) {
        cache.set(code, 0);
        return 0;
      }
      const parent = codeToParent.get(code);
      if (!parent || parent === code || !codeToParent.has(parent)) {
        cache.set(code, 0);
        return 0;
      }
      const lvl = getLevel(parent, depth + 1) + 1;
      cache.set(code, lvl);
      return lvl;
    };

    const idToLevel: Record<string, number> = {};
    MOCK_ACCOUNTS.forEach((acc) => {
      idToLevel[acc.id] = getLevel(acc.code);
    });

    return { codeToParent, childrenByCode, idToLevel };
  }, [isAccount]);

  const { codeToParent, childrenByCode, idToLevel: accountLevels } =
    accountHierarchy;

  const filtered = (mockData as GenericRow[]).filter((row) => {
    // filtri specifici Account
    if (isAccount && "accountType" in row) {
      const acc = row as any;

      if (
        accountTypeFilter !== "ALL" &&
        acc.accountType !== accountTypeFilter
      ) {
        return false;
      }

      if (
        normalSignFilter !== "ALL" &&
        acc.normalSign !== normalSignFilter
      ) {
        return false;
      }

      if (postingFilter === "MOVEMENT" && acc.isPosting !== true) {
        return false;
      }
      if (postingFilter === "TOTAL" && acc.isPosting !== false) {
        return false;
      }

      if (reportGroupFilter.trim() !== "") {
        const rg = String(acc.reportGroup ?? "").toLowerCase();
        if (!rg.includes(reportGroupFilter.trim().toLowerCase())) {
          return false;
        }
      }
    }

    const extra =
      isAccount && "reportGroup" in row
        ? ` ${(row as any).reportGroup ?? ""} ${(row as any).parentCode ?? ""}`
        : "";
    const target = `${row.code} ${row.name} ${row.description ?? ""}${extra}`.toLowerCase();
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

  // drawer laterale per le dimensioni supportate
  const renderDrawer = () => {
    if (!isDrawerOpen) return null;

    // LEGAL ENTITY
    if (isLegalEntity) {
      const editingRow = editingId
        ? MOCK_LEGAL_ENTITIES.find((r) => r.id === editingId)
        : undefined;

      return (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={closeDrawer}
          />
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
                  closeDrawer();
                }}
                onCancel={closeDrawer}
              />
            </div>
          </div>
        </div>
      );
    }

    // ACCOUNT (Piano dei Conti)
    if (isAccount) {
      const editingRow = editingId
        ? MOCK_ACCOUNTS.find((r) => r.id === editingId)
        : undefined;

      return (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={closeDrawer}
          />
          <div className="relative z-50 flex h-full w-full max-w-xl flex-col border-l border-slate-800 bg-slate-950/95 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Piano dei Conti
                </p>
                <h2 className="text-sm font-semibold text-slate-50">
                  {editingRow ? "Modifica conto" : "Nuovo conto"}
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
              <AccountForm
                initialValue={editingRow}
                onSubmit={(val) => {
                  console.log("Account salvato (mock):", val);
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

  const renderSortIcon = (
    currentField: string,
    currentDirection: SortDirection,
    field: string
  ) => {
    if (currentField !== field) return null;
    return (
      <span className="ml-1 text-[10px]">
        {currentDirection === "asc" ? "▲" : "▼"}
      </span>
    );
  };

  // Tabella per Account con:
  // - colonne selezionabili
  // - colonne ridimensionabili
  // - filtri di colonna
  // - ordinamento
  // - paginazione
  // - righe di totale evidenziate
  // - indentazione gerarchica
  // - collapse/expand rami
  const renderAccountTable = () => {
    const allRows = filtered as (Account & GenericRow)[];

    // ordinamento
    const sorted = [...allRows].sort((a, b) => {
      const field = accountSort.field;

      let va: any;
      let vb: any;

      if (field === "level") {
        va = accountLevels[a.id] ?? 0;
        vb = accountLevels[b.id] ?? 0;
      } else {
        va = (a as any)[field];
        vb = (b as any)[field];
      }

      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;

      let cmp = 0;
      if (typeof va === "boolean" || typeof vb === "boolean") {
        cmp = Number(va) - Number(vb);
      } else if (typeof va === "number" && typeof vb === "number") {
        cmp = va - vb;
      } else {
        const sa = String(va).toLowerCase();
        const sb = String(vb).toLowerCase();
        if (sa < sb) cmp = -1;
        else if (sa > sb) cmp = 1;
        else cmp = 0;
      }

      return accountSort.direction === "asc" ? cmp : -cmp;
    });

    // filtro per collapse: nascondi i discendenti se un antenato è collassato
    const visibleSorted = sorted.filter((row) => {
      const collapsedSet = collapsedCodes;
      let parentCode = row.parentCode;
      while (parentCode) {
        if (collapsedSet.has(parentCode)) return false;
        parentCode = codeToParent.get(parentCode) ?? undefined;
      }
      return true;
    });

    // paginazione
    const totalRows = visibleSorted.length;
    const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
    const currentPage = Math.min(page, totalPages);
    const start = (currentPage - 1) * pageSize;
    const pagedRows = visibleSorted.slice(start, start + pageSize);

    return (
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/80">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-950/80 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              {ACCOUNT_COLUMN_DEFS.map((col) =>
                visibleAccountColumns.includes(col.key) ? (
                  <th
                    key={col.key}
                    className="relative px-4 py-3"
                    style={
                      accountColumnWidths[col.key]
                        ? { width: accountColumnWidths[col.key] }
                        : undefined
                    }
                  >
                    <div className="flex items-center">
                      <button
                        type="button"
                        className="inline-flex items-center text-xs font-medium text-slate-300 hover:text-slate-100"
                        onClick={() => handleAccountSortClick(col.key)}
                      >
                        {col.label}
                        {renderSortIcon(
                          accountSort.field,
                          accountSort.direction,
                          col.key
                        )}
                      </button>
                      <span
                        onMouseDown={(e) =>
                          handleResizeMouseDown(e, col.key)
                        }
                        className="absolute right-0 top-0 h-full w-1 cursor-col-resize select-none"
                      />
                    </div>
                  </th>
                ) : null
              )}
              <th className="px-4 py-3 text-right">Azioni</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-xs">
            {pagedRows.map((row) => {
              const isTotalRow = !row.isPosting; // totale = non movimento
              const level = accountLevels[row.id] ?? 0;
              const children = childrenByCode.get(row.code) ?? [];
              const hasChildren = children.length > 0;
              const isCollapsed = collapsedCodes.has(row.code);

              return (
                <tr
                  key={row.id}
                  className={`hover:bg-slate-900/60 ${
                    isTotalRow ? "bg-slate-900/80" : ""
                  }`}
                >
                  {ACCOUNT_COLUMN_DEFS.map((col) => {
                    if (!visibleAccountColumns.includes(col.key)) return null;

                    let content: React.ReactNode = null;

                    switch (col.key) {
                      case "code":
                        content = (
                          <span
                            className={`font-mono text-[11px] ${
                              isTotalRow ? "text-amber-300" : "text-slate-300"
                            }`}
                          >
                            {row.code}
                            {isTotalRow && (
                              <span className="ml-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[9px] font-medium text-amber-300">
                                Totale
                              </span>
                            )}
                          </span>
                        );
                        break;
                      case "name":
                        content = (
                          <div
                            className="flex items-center gap-1 text-slate-100"
                            style={{ paddingLeft: level * 16 }}
                          >
                            {hasChildren ? (
                              <button
                                type="button"
                                onClick={() => toggleCollapse(row.code)}
                                className="mr-1 inline-flex h-4 w-4 items-center justify-center rounded hover:bg-slate-800"
                                aria-label={
                                  isCollapsed
                                    ? "Espandi ramo"
                                    : "Collassa ramo"
                                }
                              >
                                <span className="text-[9px] text-slate-300">
                                  {isCollapsed ? "▶" : "▼"}
                                </span>
                              </button>
                            ) : level > 0 ? (
                              <span className="mr-1 inline-block h-px w-3 bg-slate-600" />
                            ) : (
                              <span className="mr-1 inline-block w-4" />
                            )}
                            <span>{row.name}</span>
                          </div>
                        );
                        break;
                      case "accountType":
                        content = row.accountType;
                        break;
                      case "normalSign":
                        content = row.normalSign;
                        break;
                      case "reportGroup":
                        content = row.reportGroup ?? "-";
                        break;
                      case "isPosting":
                        content = row.isPosting ? "Movimento" : "Totale";
                        break;
                      case "isCalculated":
                        content = row.isCalculated ? "Sì" : "No";
                        break;
                      case "description":
                        content = row.description ?? "";
                        break;
                      case "level":
                        content = level;
                        break;
                    }

                    return (
                      <td
                        key={col.key}
                        className="px-4 py-2 align-top"
                        style={
                          accountColumnWidths[col.key]
                            ? { width: accountColumnWidths[col.key] }
                            : undefined
                        }
                      >
                        {content}
                      </td>
                    );
                  })}

                  <td className="px-4 py-2 text-right align-top">
                    <button
                      className="text-[11px] text-indigo-400 hover:underline"
                      onClick={() => openEdit(row.id)}
                    >
                      Modifica
                    </button>
                  </td>
                </tr>
              );
            })}

            {pagedRows.length === 0 && (
              <tr>
                <td
                  colSpan={visibleAccountColumns.length + 1}
                  className="px-4 py-6 text-center text-xs text-slate-500"
                >
                  Nessun conto trovato per il filtro corrente.
                </td>
              </tr>
            )}
          </tbody>
        </table>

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
              Pagina {Math.min(page, Math.max(1, Math.ceil(totalRows / pageSize)))} di{" "}
              {Math.max(1, Math.ceil(totalRows / pageSize))} · {totalRows} righe
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-700 px-2 py-1 disabled:opacity-40"
              >
                ←
              </button>
              <button
                type="button"
                disabled={page >= Math.max(1, Math.ceil(totalRows / pageSize))}
                onClick={() =>
                  setPage((p) =>
                    Math.min(Math.max(1, Math.ceil(totalRows / pageSize)), p + 1)
                  )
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

  // Tabella default (dimensioni non ancora specializzate) con ordinamento + paginazione
  const renderDefaultTable = () => {
    const allRows = filtered as GenericRow[];

    const sorted = [...allRows].sort((a, b) => {
      const field = defaultSort.field;
      const va = (a as any)[field];
      const vb = (b as any)[field];

      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;

      let cmp = 0;

      if (field === "status") {
        const order = { ACTIVE: 0, INACTIVE: 1 } as any;
        cmp = order[va] - order[vb];
      } else {
        const sa = String(va).toLowerCase();
        const sb = String(vb).toLowerCase();
        if (sa < sb) cmp = -1;
        else if (sa > sb) cmp = 1;
        else cmp = 0;
      }

      return defaultSort.direction === "asc" ? cmp : -cmp;
    });

    const totalRows = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
    const currentPage = Math.min(page, totalPages);
    const start = (currentPage - 1) * pageSize;
    const pagedRows = sorted.slice(start, start + pageSize);

    return (
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/80">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-950/80 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-4 py-3">
                <button
                  type="button"
                  className="inline-flex items-center text-xs font-medium text-slate-300 hover:text-slate-100"
                  onClick={() => handleDefaultSortClick("code")}
                >
                  Codice
                  {renderSortIcon(
                    defaultSort.field,
                    defaultSort.direction,
                    "code"
                  )}
                </button>
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  className="inline-flex items-center text-xs font-medium text-slate-300 hover:text-slate-100"
                  onClick={() => handleDefaultSortClick("name")}
                >
                  Nome
                  {renderSortIcon(
                    defaultSort.field,
                    defaultSort.direction,
                    "name"
                  )}
                </button>
              </th>
              <th className="px-4 py-3 hidden md:table-cell">
                <button
                  type="button"
                  className="inline-flex items-center text-xs font-medium text-slate-300 hover:text-slate-100"
                  onClick={() => handleDefaultSortClick("description")}
                >
                  Descrizione
                  {renderSortIcon(
                    defaultSort.field,
                    defaultSort.direction,
                    "description"
                  )}
                </button>
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  className="inline-flex items-center text-xs font-medium text-slate-300 hover:text-slate-100"
                  onClick={() => handleDefaultSortClick("status")}
                >
                  Stato
                  {renderSortIcon(
                    defaultSort.field,
                    defaultSort.direction,
                    "status"
                  )}
                </button>
              </th>
              <th className="px-4 py-3 text-right">Azioni</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-xs">
            {pagedRows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-900/60">
                <td className="px-4 py-2 font-mono text-[11px] text-slate-300">
                  {row.code}
                </td>
                <td className="px-4 py-2 text-slate-100">{row.name}</td>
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
                    onClick={() => openEdit(row.id)}
                  >
                    Modifica
                  </button>
                </td>
              </tr>
            ))}

            {pagedRows.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-6 text-center text-xs text-slate-500"
                >
                  Nessun elemento trovato per il filtro corrente.
                </td>
              </tr>
            )}
          </tbody>
        </table>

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
              Pagina {Math.min(page, Math.max(1, Math.ceil(totalRows / pageSize)))} di{" "}
              {Math.max(1, Math.ceil(totalRows / pageSize))} · {totalRows} righe
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-700 px-2 py-1 disabled:opacity-40"
              >
                ←
              </button>
              <button
                type="button"
                disabled={page >= Math.max(1, Math.ceil(totalRows / pageSize))}
                onClick={() =>
                  setPage((p) =>
                    Math.min(Math.max(1, Math.ceil(totalRows / pageSize)), p + 1)
                  )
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
            {isLegalEntity
              ? "Nuova Legal Entity"
              : isAccount
              ? "Nuovo conto"
              : "Nuovo elemento"}
          </button>
        </div>
      </div>

      {/* Barra info + filtri + search (+ colonne per account) */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-3 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            <span>Mock data in memoria • Nessuna persistenza a database</span>
          </div>
          {isAccount && (
            <div className="flex flex-wrap gap-2">
              <select
                value={accountTypeFilter}
                onChange={(e) =>
                  setAccountTypeFilter(e.target.value as AccountTypeFilter)
                }
                className="rounded-xl border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
              >
                <option value="ALL">Tipo conto: tutti</option>
                <option value="PL">Conto economico (PL)</option>
                <option value="BS">Stato patrimoniale (BS)</option>
                <option value="STATISTICAL">Statistico</option>
                <option value="OFF_BALANCE">Fuori bilancio</option>
              </select>
              <select
                value={normalSignFilter}
                onChange={(e) =>
                  setNormalSignFilter(e.target.value as NormalSignFilter)
                }
                className="rounded-xl border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
              >
                <option value="ALL">Segno: tutti</option>
                <option value="DEBIT">DEBIT</option>
                <option value="CREDIT">CREDIT</option>
              </select>
              <select
                value={postingFilter}
                onChange={(e) =>
                  setPostingFilter(e.target.value as PostingFilter)
                }
                className="rounded-xl border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
              >
                <option value="ALL">Movimento / Totale</option>
                <option value="MOVEMENT">Solo conti di movimento</option>
                <option value="TOTAL">Solo conti di totale</option>
              </select>
              <input
                value={reportGroupFilter}
                onChange={(e) => setReportGroupFilter(e.target.value)}
                placeholder="Report group..."
                className="rounded-xl border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500"
              />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 md:items-end">
          <div className="flex items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca per codice, nome, descrizione..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 md:w-72"
            />
            {isAccount && (
              <div className="relative">
                <button
                  type="button"
                  className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs text-slate-100 hover:bg-slate-900"
                  onClick={() => setShowColumnPicker((v) => !v)}
                >
                  Colonne
                </button>
                {showColumnPicker && (
                  <div className="absolute right-0 z-30 mt-2 w-56 rounded-xl border border-slate-800 bg-slate-950 p-3 text-[11px] text-slate-200 shadow-xl">
                    <p className="mb-2 font-medium text-slate-300">
                      Colonne visibili
                    </p>
                    <div className="space-y-1">
                      {ACCOUNT_COLUMN_DEFS.map((col) => (
                        <label
                          key={col.key}
                          className="flex items-center justify-between gap-2"
                        >
                          <span>{col.label}</span>
                          <input
                            type="checkbox"
                            className="h-3 w-3"
                            checked={visibleAccountColumns.includes(col.key)}
                            onChange={() => toggleAccountColumn(col.key)}
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabella elementi */}
      {isAccount ? renderAccountTable() : renderDefaultTable()}

      {/* Drawer laterale */}
      {renderDrawer()}
    </div>
  );
}
