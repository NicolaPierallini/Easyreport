// src/app/easyreport/data-model/[dimension]/page.tsx
"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
// src/app/easyreport/data-model/[dimension]/page.tsx
import { useAccounts } from "@/hooks/useAccounts";

// ⚠️ Notare il path: ora siamo sotto /data-model, quindi andiamo a ../../model
import {
  DIMENSIONS, // non usato direttamente, ma ok se serve in futuro
  getDimensionConfig,
} from "../../model/dimensions-config";

// Legal Entity
import {
  LegalEntityForm,
  MOCK_LEGAL_ENTITIES,
  LegalEntity,
} from "../../model/legal-entity";

// Account (Piano dei Conti)
import {
  AccountForm,
  MOCK_ACCOUNTS,
  Account,
} from "../../model/account";

// Gerarchie Piano dei Conti
import AccountHierarchiesView from "../../model/account/hierarchies/HierarchiesView";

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

  // Tab attiva per ACCOUNT: "structure" (piano dei conti) o "hierarchies"
  const [activeAccountTab, setActiveAccountTab] = useState<
    "structure" | "hierarchies"
  >("structure");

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

  const {
  accounts,
  loading: accountsLoading,
  error: accountsError,
  addAccount,
  editAccount,
  removeAccount,
} = useAccounts();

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

  // se cambio dimensione, resetto la tab account
  useEffect(() => {
    setActiveAccountTab("structure");
  }, [dimensionKey]);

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
    // Legal Entity: usa ancora i mock
    if (isLegalEntity) {
      return MOCK_LEGAL_ENTITIES as (LegalEntity & GenericRow)[];
    }

    // Account: mappa i dati dal DB (hook useAccounts) alla struttura usata dalla tabella
    if (isAccount) {
      return accounts.map((a: any) => ({
        id: a.id,
        code: a.code,
        name: a.name,
        description: a.description ?? undefined,
        status: a.is_active ? ("ACTIVE" as Status) : ("INACTIVE" as Status),
        accountType: a.account_type,
        normalSign: a.normal_sign,
        reportGroup: a.report_group,
        isPosting: a.is_posting,
        isCalculated: a.is_calculated,
      })) as any;
    }

    // Tutte le altre dimensioni: mock di default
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
  }, [accounts, dimConfig, isAccount, isLegalEntity]);

  // Gerarchia Account: id -> parent_id, id -> children, id -> livello
  const accountHierarchy = useMemo(() => {
    if (!isAccount) {
      return {
        idToParentId: new Map<string, string | undefined>(),
        childrenById: new Map<string, string[]>(),
        idToLevel: {} as Record<string, number>,
      };
    }

    const idToParentId = new Map<string, string | undefined>();
    const childrenById = new Map<string, string[]>();

    // accounts viene dall'hook useAccounts
    accounts.forEach((acc: any) => {
      // parent_id può essere null
      idToParentId.set(acc.id, acc.parent_id ?? undefined);
      if (acc.parent_id) {
        const parentId = acc.parent_id as string;
        const arr = childrenById.get(parentId) ?? [];
        arr.push(acc.id);
        childrenById.set(parentId, arr);
      }
    });

    const cache = new Map<string, number>();

    const getLevel = (id: string): number => {
      if (cache.has(id)) return cache.get(id)!;
      const parentId = idToParentId.get(id);
      if (!parentId) {
        cache.set(id, 0);
        return 0;
      }
      const level = getLevel(parentId) + 1;
      cache.set(id, level);
      return level;
    };

    const idToLevel: Record<string, number> = {};
    accounts.forEach((acc: any) => {
      idToLevel[acc.id] = getLevel(acc.id);
    });

    return { idToParentId, childrenById, idToLevel };
  }, [accounts, isAccount]);

  const filtered = useMemo(() => {
    const rows = mockData;

    if (!search && !isAccount) {
      return rows;
    }

    return rows.filter((row) => {
      if (isAccount) {
        const acc = row as Account & GenericRow;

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
  }, [
    mockData,
    search,
    isAccount,
    accountTypeFilter,
    normalSignFilter,
    postingFilter,
    reportGroupFilter,
  ]);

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
        ? accounts.find((r) => r.id === editingId)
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
                onSubmit={async (val) => {
                  // ATTENZIONE: adatta questi nomi
                  // ai field effettivi del tuo AccountForm
                  const input = {
                    code: val.code,
                    name: val.name,
                    description: val.description ?? null,
                    // nel form serve un campo che rappresenti il padre (id o codice)
                    parent_id: val.parentId ?? null,
                    account_type: val.accountType,   // es. "BS" | "PL" | ...
                    normal_sign: val.normalSign,     // "DEBIT" | "CREDIT"
                    report_group: val.reportGroup ?? null,
                    is_posting: val.isPosting,
                    is_calculated: val.isCalculated ?? false,
                    is_active: val.isActive ?? true,
                  };

                  if (editingRow) {
                    // update
                    await editAccount(editingRow.id, input);
                  } else {
                    // create
                    await addAccount(input);
                  }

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

  // Tabella specifica per Account (Piano dei conti)
  const renderAccountTable = () => {
    const rows = filtered as (Account & GenericRow)[];
    const { idToLevel } = accountHierarchy;

    const sorted = [...rows].sort((a, b) => {
      const field = accountSort.field;

      const va = (a as any)[field];
      const vb = (b as any)[field];

      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;

      let cmp = 0;

      if (field === "code") {
        const sa = String(va);
        const sb = String(vb);
        if (sa < sb) cmp = -1;
        else if (sa > sb) cmp = 1;
        else cmp = 0;
      } else if (field === "name" || field === "description") {
        const sa = String(va).toLowerCase();
        const sb = String(vb).toLowerCase();
        if (sa < sb) cmp = -1;
        else if (sa > sb) cmp = 1;
        else cmp = 0;
      } else {
        const sa = String(va);
        const sb = String(vb);
        if (sa < sb) cmp = -1;
        else if (sa > sb) cmp = 1;
        else cmp = 0;
      }

      return accountSort.direction === "asc" ? cmp : -cmp;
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
              {ACCOUNT_COLUMN_DEFS.filter((col) =>
                visibleAccountColumns.includes(col.key)
              ).map((col) => (
                <th
                  key={col.key}
                  className="relative px-4 py-3"
                  style={{
                    width: accountColumnWidths[col.key] ?? undefined,
                  }}
                >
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
                  {/* handle per resize */}
                  <span
                    className="absolute right-0 top-0 h-full w-1 cursor-col-resize bg-transparent"
                    onMouseDown={(e) =>
                      handleResizeMouseDown(e, col.key)
                    }
                  />
                </th>
              ))}
              <th className="px-4 py-3 text-right text-xs font-medium text-slate-300">
                Azioni
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-xs">
            {pagedRows.map((row) => {
              const level = idToLevel[row.id] ?? 0;
              const isCollapsed = collapsedCodes.has(row.code);
              const hasChildren =
                accountHierarchy.childrenById &&
                accountHierarchy.childrenById.has(row.id);

              return (
                <tr key={row.id} className="hover:bg-slate-900/70">
                  {ACCOUNT_COLUMN_DEFS.filter((col) =>
                    visibleAccountColumns.includes(col.key)
                  ).map((col) => {
                    let content: React.ReactNode = null;

                    if (col.key === "code") {
                      content = (
                        <div className="flex items-center gap-1">
                          <div
                            className="flex items-center"
                            style={{
                              paddingLeft: `${level * 16}px`,
                            }}
                          >
                            {hasChildren && (
                              <button
                                type="button"
                                className="mr-1 rounded px-1 text-[10px] text-slate-300 hover:bg-slate-800"
                                onClick={() => toggleCollapse(row.code)}
                              >
                                {isCollapsed ? "+" : "−"}
                              </button>
                            )}
                            <span className="font-mono text-[11px] text-slate-200">
                              {row.code}
                            </span>
                          </div>
                        </div>
                      );
                    } else if (col.key === "name") {
                      content = (
                        <span className="text-slate-100">{row.name}</span>
                      );
                    } else if (col.key === "accountType") {
                      content = (
                        <span className="text-slate-300">
                          {row.accountType}
                        </span>
                      );
                    } else if (col.key === "normalSign") {
                      content = (
                        <span className="text-slate-300">
                          {row.normalSign}
                        </span>
                      );
                    } else if (col.key === "reportGroup") {
                      content = (
                        <span className="text-slate-300">
                          {(row as any).reportGroup ?? "-"}
                        </span>
                      );
                    } else if (col.key === "isPosting") {
                      content = (
                        <span className="text-slate-300">
                          {row.isPosting ? "Movimento" : "Totale"}
                        </span>
                      );
                    } else if (col.key === "isCalculated") {
                      content = (
                        <span className="text-slate-300">
                          {row.isCalculated ? "Sì" : "No"}
                        </span>
                      );
                    } else if (col.key === "description") {
                      content = (
                        <span className="text-slate-300">
                          {row.description ?? "-"}
                        </span>
                      );
                    } else if (col.key === "level") {
                      content = (
                        <span className="text-slate-300">
                          {level.toString()}
                        </span>
                      );
                    }

                    return (
                      <td key={col.key} className="px-4 py-2 align-top">
                        {content}
                      </td>
                    );
                  })}

                  <td className="px-4 py-2 text-right">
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
                  colSpan={
                    ACCOUNT_COLUMN_DEFS.filter((col) =>
                      visibleAccountColumns.includes(col.key)
                    ).length + 1
                  }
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
              <th className="px-4 py-3">Descrizione</th>
              <th className="px-4 py-3 text-right">Azioni</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-xs">
            {pagedRows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-900/70">
                <td className="px-4 py-2 font-mono text-[11px] text-slate-200">
                  {row.code}
                </td>
                <td className="px-4 py-2 text-slate-100">{row.name}</td>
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
                <td className="px-4 py-2 text-slate-300">
                  {row.description ?? "-"}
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

          {/* Tab solo per Piano dei Conti */}
          {isAccount && (
            <div className="mt-4 inline-flex rounded-full bg-slate-900/60 p-1 text-xs">
              <button
                type="button"
                onClick={() => setActiveAccountTab("structure")}
                className={`rounded-full px-3 py-1.5 ${
                  activeAccountTab === "structure"
                    ? "bg-slate-800 text-slate-50"
                    : "text-slate-400 hover:text-slate-100"
                }`}
              >
                Piano dei conti
              </button>
              <button
                type="button"
                onClick={() => setActiveAccountTab("hierarchies")}
                className={`rounded-full px-3 py-1.5 ${
                  activeAccountTab === "hierarchies"
                    ? "bg-slate-800 text-slate-50"
                    : "text-slate-400 hover:text-slate-100"
                }`}
              >
                Gerarchie
              </button>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button className="rounded-xl border border-slate-700 px-3 py-2 text-xs hover:bg-slate-900">
            Importa
          </button>
          <button className="rounded-xl border border-slate-700 px-3 py-2 text-xs hover:bg-slate-900">
            Esporta
          </button>
          {/* Nuovo elemento solo se:
              - non è account, oppure
              - è account e siamo sulla tab "Piano dei conti"
           */}
          {(!isAccount || activeAccountTab === "structure") && (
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
          )}
        </div>
      </div>

      {/* Barra info + filtri + search (+ colonne per account) 
          → solo per tab "Piano dei conti" oppure per dimensioni non account
      */}
      {(!isAccount || activeAccountTab === "structure") && (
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
                  placeholder="Report group."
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
                placeholder="Cerca per codice, nome, descrizione."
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
      )}

      {/* Contenuto principale:
          - Account / tab struttura → tabella conti
          - Account / tab gerarchie → editor gerarchie
          - altre dimensioni → tabella standard
      */}
      {isAccount ? (
        activeAccountTab === "structure" ? (
          renderAccountTable()
        ) : (
          <AccountHierarchiesView />
        )
      ) : (
        renderDefaultTable()
      )}

      {/* Drawer laterale:
          - per Legal Entity sempre
          - per Account solo nella tab "Piano dei conti"
      */}
      {(isAccount ? activeAccountTab === "structure" : true) && renderDrawer()}
    </div>
  );
}
