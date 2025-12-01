"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useAccounts } from "@/hooks/useAccounts";
import { AccountForm } from "../../../model/account/form";
import type { Account } from "../../../model/account/types";
import AccountHierarchiesView from "../../../model/account/hierarchies/HierarchiesView";
import SideDrawer from "./SideDrawer";

type Status = "ACTIVE" | "INACTIVE";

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
type AccountTypeFilter = "ALL" | "BS" | "PL" | "STATISTICAL" | "OFF_BALANCE";
type NormalSignFilter = "ALL" | "DEBIT" | "CREDIT";
type PostingFilter = "ALL" | "MOVEMENT" | "TOTAL";

type Props = {
  dimConfig: any;
};

const AccountDimensionModule: React.FC<Props> = ({ dimConfig }) => {
  const {
    accounts,
    loading: accountsLoading,
    error: accountsError,
    addAccount,
    editAccount,
  } = useAccounts();

  const [search, setSearch] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"structure" | "hierarchies">(
    "structure"
  );

  const [visibleAccountColumns, setVisibleAccountColumns] =
    useState<AccountColumnKey[]>([
      "code",
      "name",
      "accountType",
      "normalSign",
      "reportGroup",
      "isPosting",
      "level",
    ]);
  const [showColumnPicker, setShowColumnPicker] = useState(false);

  const [accountSort, setAccountSort] = useState<{
    field: AccountSortKey;
    direction: SortDirection;
  }>({
    field: "code",
    direction: "asc",
  });

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [collapsedCodes, setCollapsedCodes] = useState<Set<string>>(new Set());

  const [accountTypeFilter, setAccountTypeFilter] =
    useState<AccountTypeFilter>("ALL");
  const [normalSignFilter, setNormalSignFilter] =
    useState<NormalSignFilter>("ALL");
  const [postingFilter, setPostingFilter] = useState<PostingFilter>("ALL");
  const [reportGroupFilter, setReportGroupFilter] = useState("");

  const [accountColumnWidths, setAccountColumnWidths] = useState<
    Partial<Record<AccountColumnKey, number>>
  >({});
  const [resizing, setResizing] = useState<{
    key: AccountColumnKey;
    startX: number;
    startWidth: number;
  } | null>(null);

  const mockData = useMemo(
    () =>
      accounts.map((a: any) => ({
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
      })) as any[],
    [accounts]
  );

  const accountHierarchy = useMemo(() => {
    const idToParentId = new Map<string, string | undefined>();
    const childrenById = new Map<string, string[]>();

    accounts.forEach((acc: any) => {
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
  }, [accounts]);

  const filtered = useMemo(() => {
    const rows = mockData;

    if (!search) {
      return rows.filter((row) => {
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

        return true;
      });
    }

    return rows.filter((row) => {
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

      const extra = ` ${(row as any).reportGroup ?? ""}`;
      const target = `${row.code} ${row.name} ${
        row.description ?? ""
      }${extra}`.toLowerCase();
      return target.includes(search.toLowerCase());
    });
  }, [
    mockData,
    search,
    accountTypeFilter,
    normalSignFilter,
    postingFilter,
    reportGroupFilter,
  ]);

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

  useEffect(() => {
    setPage(1);
  }, [
    search,
    pageSize,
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

  const renderAccountTable = () => {
    const rows = filtered as (Account & any)[];
    const { idToLevel, childrenById } = accountHierarchy;

    const codeToId = new Map<string, string>();
    (accounts as any[]).forEach((a) => {
      if (a.code && a.id) {
        codeToId.set(a.code, a.id);
      }
    });

    const hiddenIds = new Set<string>();

    const visitDescendants = (id: string) => {
      const children = childrenById.get(id) ?? [];
      for (const childId of children) {
        if (!hiddenIds.has(childId)) {
          hiddenIds.add(childId);
          visitDescendants(childId);
        }
      }
    };

    collapsedCodes.forEach((code) => {
      const id = codeToId.get(code);
      if (id) {
        visitDescendants(id);
      }
    });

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

    const visibleRows = sorted.filter((row) => !hiddenIds.has(row.id));

    const totalRows = visibleRows.length;
    const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
    const currentPage = Math.min(page, totalPages);
    const start = (currentPage - 1) * pageSize;
    const pagedRows = visibleRows.slice(start, start + pageSize);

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
                  <span
                    className="absolute right-0 top-0 h-full w-1 cursor-col-resize bg-transparent"
                    onMouseDown={(e) => handleResizeMouseDown(e, col.key)}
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
                          {(row as any).accountType}
                        </span>
                      );
                    } else if (col.key === "normalSign") {
                      content = (
                        <span className="text-slate-300">
                          {(row as any).normalSign}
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
                          {(row as any).isPosting ? "Movimento" : "Totale"}
                        </span>
                      );
                    } else if (col.key === "isCalculated") {
                      content = (
                        <span className="text-slate-300">
                          {(row as any).isCalculated ? "Sì" : "No"}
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
              Pagina{" "}
              {Math.min(page, Math.max(1, Math.ceil(totalRows / pageSize)))} di{" "}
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
                disabled={
                  page >= Math.max(1, Math.ceil(totalRows / pageSize))
                }
                onClick={() =>
                  setPage((p) =>
                    Math.min(
                      Math.max(1, Math.ceil(totalRows / pageSize)),
                      p + 1
                    )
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

  const editingRow = editingId
    ? (accounts.find((r: any) => r.id === editingId) as any)
    : undefined;

  const parentOptionsRaw =
    ((accounts as any[])?.filter((a) => a.is_posting === false) ?? []) || [];
  const parentOptions = parentOptionsRaw.map((p) => ({
    id: p.id as string,
    code: p.code as string,
    name: p.name as string,
  }));

  const initialValue = editingRow
    ? {
        id: editingRow.id as string,
        code: (editingRow.code as string) ?? "",
        name: (editingRow.name as string) ?? "",
        description: (editingRow.description as string) ?? "",
        parentId: (editingRow.parent_id as string | null) ?? null,
        accountType: (editingRow.account_type as string) ?? "PL",
        normalSign:
          (editingRow.normal_sign as "DEBIT" | "CREDIT") ?? "DEBIT",
        reportGroup: (editingRow.report_group as string) ?? "",
        isPosting: Boolean(editingRow.is_posting),
        isCalculated: Boolean(editingRow.is_calculated),
        status: editingRow.is_active ? "ACTIVE" : "INACTIVE",
        formula: (editingRow.formula as string | null) ?? "",
      }
    : undefined;

  return (
    <>
      {/* Tabs + pulsanti principali */}
      <div className="flex items-start justify-between gap-4">
        <div className="mt-2 inline-flex rounded-full bg-slate-900/60 p-1 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("structure")}
            className={`rounded-full px-3 py-1.5 ${
              activeTab === "structure"
                ? "bg-slate-800 text-slate-50"
                : "text-slate-400 hover:text-slate-100"
            }`}
          >
            Piano dei conti
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("hierarchies")}
            className={`rounded-full px-3 py-1.5 ${
              activeTab === "hierarchies"
                ? "bg-slate-800 text-slate-50"
                : "text-slate-400 hover:text-slate-100"
            }`}
          >
            Gerarchie
          </button>
        </div>

        <div className="flex gap-2">
          <button className="rounded-xl border border-slate-700 px-3 py-2 text-xs hover:bg-slate-900">
            Importa
          </button>
          <button className="rounded-xl border border-slate-700 px-3 py-2 text-xs hover:bg-slate-900">
            Esporta
          </button>
          {activeTab === "structure" && (
            <button
              className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-500"
              onClick={openNew}
            >
              Nuovo conto
            </button>
          )}
        </div>
      </div>

      {/* Barra info + filtri + search (solo struttura) */}
      {activeTab === "structure" && (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-3 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-2 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-2 w-2 rounded-full ${
                  accountsError ? "bg-red-400" : "bg-emerald-400"
                }`}
              />
              <span>
                Piano dei conti collegato a Supabase
                {accountsLoading && " • caricamento in corso..."}
                {accountsError && " • errore nel caricamento (vedi console)"}
              </span>
            </div>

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
          </div>

          <div className="flex flex-col gap-2 md:items-end">
            <div className="flex items-center gap-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cerca per codice, nome, descrizione."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 md:w-72"
              />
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
            </div>
          </div>
        </div>
      )}

      {/* Contenuto principale */}
      {activeTab === "structure" ? (
        renderAccountTable()
      ) : (
        <AccountHierarchiesView accounts={accounts} />
      )}

      {/* Drawer conta */}
      <SideDrawer
        open={isDrawerOpen && activeTab === "structure"}
        onClose={closeDrawer}
        badge="Piano dei Conti"
        title={editingRow ? "Modifica conto" : "Nuovo conto"}
        subtitle={
          editingRow ? `${editingRow.code} · ${editingRow.name}` : undefined
        }
        widthClass="max-w-xl"
      >
        <AccountForm
          initialValue={initialValue}
          parentOptions={parentOptions}
          onSubmit={async (val) => {
            const input = {
              code: val.code,
              name: val.name,
              description: val.description ?? null,
              parent_id: val.parentId ?? null,
              account_type: val.accountType,
              normal_sign: val.normalSign,
              report_group: val.reportGroup ?? null,
              is_posting: val.isPosting,
              is_calculated: val.isCalculated,
              is_active: val.status === "ACTIVE",
            };

            if (editingRow) {
              await editAccount(editingRow.id, input);
            } else {
              await addAccount(input);
            }

            closeDrawer();
          }}
          onCancel={closeDrawer}
        />
      </SideDrawer>
    </>
  );
};

export default AccountDimensionModule;
