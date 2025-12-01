"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAccounts } from "@/hooks/useAccounts";
import { useCostCenters } from "@/hooks/useCostCenters";
import { useDivisions } from "@/hooks/useDivisions";
import { useLegalEntities } from "@/hooks/useLegalEntities";

import { CostCenterForm } from "../../model/cost-center/form";
import { DivisionForm } from "../../model/division/form";
import { LegalEntityForm } from "../../model/legal-entity/form";

import DivisionHierarchiesView from "../../model/division/hierarchies/DivisionHierarchiesView";
import LegalEntityHierarchiesView from "../../model/legal-entity/hierarchies/LegalEntityHierarchiesView";

// Config dimensioni
import {
  DIMENSIONS,
  getDimensionConfig,
} from "../../model/dimensions-config";

// Account (Piano dei Conti)
import { AccountForm } from "../../model/account/form";
import type { Account } from "../../model/account/types";

// Gerarchie Piano dei Conti
import AccountHierarchiesView from "../../model/account/hierarchies/HierarchiesView";

// Gerarchie Centri di Costo
import CostCenterHierarchiesView from "../../model/cost-center/hierarchies/CostCenterHierarchiesView";

type Status = "ACTIVE" | "INACTIVE";

type GenericRow = {
  id: string;
  code: string;
  name: string;
  status: Status;
  description?: string;
};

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

  const [activeAccountTab, setActiveAccountTab] = useState<
    "structure" | "hierarchies"
  >("structure");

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

  const [defaultSort, setDefaultSort] = useState<{
    field: DefaultSortKey;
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

  const isLegalEntity = dimConfig?.key === "legal-entity";
  const isAccount = dimConfig?.key === "account";
  const isCostCenter = dimConfig?.key === "cost-center";
  const isDivision = dimConfig?.key === "division";

  const {
    accounts,
    loading: accountsLoading,
    error: accountsError,
    reload,
    addAccount,
    editAccount,
    removeAccount,
  } = useAccounts();

  const {
    costCenters,
    loading: costCentersLoading,
    error: costCentersError,
    reload: reloadCostCenters,
    addCostCenter,
    editCostCenter,
    removeCostCenter,
  } = useCostCenters();

  const {
    divisions,
    loading: divisionsLoading,
    error: divisionsError,
    reload: reloadDivisions,
    addDivision,
    editDivision,
    removeDivision,
  } = useDivisions();

  const {
    legalEntities,
    loading: legalEntitiesLoading,
    error: legalEntitiesError,
    reload: reloadLegalEntities,
    addLegalEntity,
    editLegalEntity,
    removeLegalEntity,
  } = useLegalEntities();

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

  useEffect(() => {
    setActiveAccountTab("structure");
  }, [dimensionKey]);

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

  const mockData = useMemo(() => {
    // Legal Entity collegata a Supabase
    if (isLegalEntity) {
      return legalEntities.map((le: any) => ({
        id: le.id,
        code: le.code,
        name: le.name,
        description: le.description ?? undefined,
        status: le.is_active ? ("ACTIVE" as Status) : ("INACTIVE" as Status),
      })) as GenericRow[];
    }

    // Accounts collegati a Supabase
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

    // Centri di costo collegati a Supabase
    if (isCostCenter) {
      return costCenters.map((c: any) => ({
        id: c.id,
        code: c.code,
        name: c.name,
        description: c.description ?? undefined,
        status: c.is_active ? ("ACTIVE" as Status) : ("INACTIVE" as Status),
      })) as GenericRow[];
    }

    // Divisioni collegate a Supabase
    if (isDivision) {
      return divisions.map((d: any) => ({
        id: d.id,
        code: d.code,
        name: d.name,
        description: d.description ?? undefined,
        status: d.is_active ? ("ACTIVE" as Status) : ("INACTIVE" as Status),
      })) as GenericRow[];
    }

    // Mock generici per altre dimensioni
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
  }, [
    accounts,
    costCenters,
    divisions,
    legalEntities,
    dimConfig,
    isAccount,
    isCostCenter,
    isDivision,
    isLegalEntity,
  ]);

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
  }, [accounts, isAccount]);

  const filtered = useMemo(() => {
    const rows = mockData;

    if (!search && !isAccount) {
      return rows;
    }

    return rows.filter((row) => {
      if (isAccount) {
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
          ? ` ${(row as any).reportGroup ?? ""}`
          : "";
      const target = `${row.code} ${row.name} ${
        row.description ?? ""
      }${extra}`.toLowerCase();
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

  const renderDrawer = () => {
    if (!isDrawerOpen) return null;

    // LEGAL ENTITY
    if (isLegalEntity) {
      const editingRow = editingId
        ? (legalEntities.find((le: any) => le.id === editingId) as any)
        : undefined;

      const parentOptions =
        (legalEntities as any[])
          ?.filter((le) => !editingRow || le.id !== editingRow.id)
          .map((le) => ({
            code: le.code as string,
            name: le.name as string,
          })) ?? [];

      const initialValue = editingRow
        ? {
            id: editingRow.id as string,
            code: (editingRow.code as string) ?? "",
            name: (editingRow.name as string) ?? "",
            legal_name: (editingRow.legal_name as string) ?? "",
            description: (editingRow.description as string) ?? "",
            country_code: (editingRow.country_code as string) ?? "IT",
            currency_code: (editingRow.currency_code as string) ?? "EUR",
            entity_type:
              (editingRow.entity_type as
                | "HOLDING"
                | "OPERATING"
                | "BRANCH"
                | "SPV"
                | "JV") ?? "OPERATING",
            legal_form: (editingRow.legal_form as string) ?? "",
            tax_id: (editingRow.tax_id as string) ?? "",
            registration_number:
              (editingRow.registration_number as string) ?? "",
            consolidation_method:
              (editingRow.consolidation_method as
                | "FULL"
                | "PROPORTIONATE"
                | "EQUITY"
                | "NONE") ?? "FULL",
            ownership_percentage:
              Number(editingRow.ownership_percentage ?? 100.0),
            parent_legal_entity_code:
              (editingRow.parent_legal_entity_code as string) ?? "",
            primary_gaap:
              (editingRow.primary_gaap as
                | "IFRS"
                | "LOCAL_GAAP"
                | "US_GAAP"
                | "OTHER") ?? "IFRS",
            incorporation_date:
              (editingRow.incorporation_date as string | null) ?? "",
            deactivation_date:
              (editingRow.deactivation_date as string | null) ?? "",
            status: editingRow.is_active ? "ACTIVE" : "INACTIVE",
          }
        : undefined;

      return (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={closeDrawer}
          />
          <div className="relative z-50 flex h-full w-full max-w-3xl flex-col border-l border-slate-800 bg-slate-950/95 shadow-2xl">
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
                initialValue={initialValue}
                parentOptions={parentOptions}
                onSubmit={async (val) => {
                  const input = {
                    code: val.code,
                    name: val.name,
                    legal_name: val.legal_name ?? null,
                    description: val.description ?? null,
                    country_code: val.country_code,
                    currency_code: val.currency_code,
                    entity_type: val.entity_type,
                    legal_form: val.legal_form ?? null,
                    tax_id: val.tax_id ?? null,
                    registration_number: val.registration_number ?? null,
                    consolidation_method: val.consolidation_method,
                    ownership_percentage: val.ownership_percentage,
                    parent_legal_entity_code:
                      val.parent_legal_entity_code &&
                      val.parent_legal_entity_code !== ""
                        ? val.parent_legal_entity_code
                        : null,
                    primary_gaap: val.primary_gaap,
                    incorporation_date:
                      val.incorporation_date &&
                      val.incorporation_date !== ""
                        ? val.incorporation_date
                        : null,
                    deactivation_date:
                      val.deactivation_date &&
                      val.deactivation_date !== ""
                        ? val.deactivation_date
                        : null,
                    is_active: val.status === "ACTIVE",
                  };

                  if (editingRow) {
                    await editLegalEntity(editingRow.id, input);
                  } else {
                    await addLegalEntity(input);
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

    // ACCOUNT (Piano dei Conti)
    if (isAccount) {
      const editingRow = editingId
        ? (accounts.find((r: any) => r.id === editingId) as any)
        : undefined;

      // Conti padre = tutti i conti NON di movimento (is_posting = false)
      const parentOptionsRaw =
        ((accounts as any[])?.filter((a) => a.is_posting === false) ??
          []) || [];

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
            // opzionale: se aggiungerai una colonna formula sul DB
            formula: (editingRow.formula as string | null) ?? "",
          }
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
                initialValue={initialValue}
                parentOptions={parentOptions}
                onSubmit={async (val) => {
                  // mapping verso Supabase
                  const input = {
                    code: val.code,
                    name: val.name,
                    description: val.description ?? null,
                    parent_id: val.parentId ?? null,
                    account_type: val.accountType, // "BS" | "PL" | ...
                    normal_sign: val.normalSign, // "DEBIT" | "CREDIT"
                    report_group: val.reportGroup ?? null,
                    is_posting: val.isPosting,
                    is_calculated: val.isCalculated,
                    is_active: val.status === "ACTIVE",
                    // formula: qui potrai aggiungere la colonna sul DB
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
            </div>
          </div>
        </div>
      );
    }

    // CENTRO DI COSTO
    if (isCostCenter) {
      const editingRow = editingId
        ? (mockData.find((r) => r.id === editingId) as GenericRow | undefined)
        : undefined;

      const initialValue = editingRow
        ? {
            id: editingRow.id,
            code: editingRow.code,
            name: editingRow.name,
            description: editingRow.description ?? "",
            status: editingRow.status,
          }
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
                  Centri di costo
                </p>
                <h2 className="text-sm font-semibold text-slate-50">
                  {editingRow
                    ? "Modifica centro di costo"
                    : "Nuovo centro di costo"}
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
              <CostCenterForm
                initialValue={initialValue}
                onSubmit={async (val) => {
                  const input = {
                    code: val.code,
                    name: val.name,
                    description: val.description ?? null,
                    is_active: val.status === "ACTIVE",
                  };

                  if (editingRow) {
                    await editCostCenter(editingRow.id, input);
                  } else {
                    await addCostCenter(input);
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

    // DIVISIONI
    if (isDivision) {
      const editingRow = editingId
        ? (mockData.find((r) => r.id === editingId) as GenericRow | undefined)
        : undefined;

      const initialValue = editingRow
        ? {
            id: editingRow.id,
            code: editingRow.code,
            name: editingRow.name,
            description: editingRow.description ?? "",
            status: editingRow.status,
          }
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
                  Divisioni
                </p>
                <h2 className="text-sm font-semibold text-slate-50">
                  {editingRow ? "Modifica divisione" : "Nuova divisione"}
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
              <DivisionForm
                initialValue={initialValue}
                onSubmit={async (val) => {
                  const input = {
                    code: val.code,
                    name: val.name,
                    description: val.description ?? null,
                    is_active: val.status === "ACTIVE",
                  };

                  if (editingRow) {
                    await editDivision(editingRow.id, input);
                  } else {
                    await addDivision(input);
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

  const renderAccountTable = () => {
    const rows = filtered as (Account & GenericRow)[];
    const { idToLevel, childrenById } = accountHierarchy;

    // 1) Mappa code -> id per capire chi sono i nodi da collassare
    const codeToId = new Map<string, string>();
    (accounts as any[]).forEach((a) => {
      if (a.code && a.id) {
        codeToId.set(a.code, a.id);
      }
    });

    // 2) Calcolo l’elenco di ID da nascondere in base ai nodi collassati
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

    // 3) Ordino le righe come prima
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

    // 4) Applico il "collassa": tolgo tutte le righe i cui ID sono nascosti
    const visibleRows = sorted.filter((row) => !hiddenIds.has(row.id));

    // 5) Paginazione sui soli visibleRows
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
              {Math.min(
                page,
                Math.max(1, Math.ceil(totalRows / pageSize))
              )}{" "}
              di {Math.max(1, Math.ceil(totalRows / pageSize))} · {totalRows}{" "}
              righe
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
              {Math.min(
                page,
                Math.max(1, Math.ceil(totalRows / pageSize))
              )}{" "}
              di {Math.max(1, Math.ceil(totalRows / pageSize))} · {totalRows}{" "}
              righe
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

  return (
    <div className="relative flex flex-col gap-6 p-6">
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

          {(isAccount || isCostCenter || isDivision || isLegalEntity) && (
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
                {isAccount
                  ? "Piano dei conti"
                  : isCostCenter
                  ? "Centri di costo"
                  : isDivision
                  ? "Divisioni"
                  : "Legal Entity"}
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
          {(
            !(isAccount || isCostCenter || isDivision || isLegalEntity) ||
            activeAccountTab === "structure"
          ) && (
            <button
              className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-500"
              onClick={openNew}
            >
              {isLegalEntity
                ? "Nuova Legal Entity"
                : isAccount
                ? "Nuovo conto"
                : isCostCenter
                ? "Nuovo centro di costo"
                : isDivision
                ? "Nuova divisione"
                : "Nuovo elemento"}
            </button>
          )}
        </div>
      </div>

      {(!isAccount || activeAccountTab === "structure") && (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-3 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-2 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-2 w-2 rounded-full ${
                  isAccount
                    ? accountsError
                      ? "bg-red-400"
                      : "bg-emerald-400"
                    : isCostCenter
                    ? costCentersError
                      ? "bg-red-400"
                      : "bg-emerald-400"
                    : isDivision
                    ? divisionsError
                      ? "bg-red-400"
                      : "bg-emerald-400"
                    : isLegalEntity
                    ? legalEntitiesError
                      ? "bg-red-400"
                      : "bg-emerald-400"
                    : "bg-amber-400"
                }`}
              />
              {isAccount || isCostCenter || isDivision || isLegalEntity ? (
                <span>
                  {isAccount
                    ? "Piano dei conti collegato a Supabase"
                    : isCostCenter
                    ? "Centri di costo collegati a Supabase"
                    : isDivision
                    ? "Divisioni collegate a Supabase"
                    : "Legal Entity collegate a Supabase"}
                  {isAccount &&
                    accountsLoading &&
                    " • caricamento in corso..."}
                  {isAccount &&
                    accountsError &&
                    " • errore nel caricamento (vedi console)"}
                  {isCostCenter &&
                    costCentersLoading &&
                    " • caricamento in corso..."}
                  {isCostCenter &&
                    costCentersError &&
                    " • errore nel caricamento (vedi console)"}
                  {isDivision &&
                    divisionsLoading &&
                    " • caricamento in corso..."}
                  {isDivision &&
                    divisionsError &&
                    " • errore nel caricamento (vedi console)"}
                  {isLegalEntity &&
                    legalEntitiesLoading &&
                    " • caricamento in corso..."}
                  {isLegalEntity &&
                    legalEntitiesError &&
                    " • errore nel caricamento (vedi console)"}
                </span>
              ) : (
                <span>
                  Mock data in memoria • Nessuna persistenza a database
                </span>
              )}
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

      {isAccount || isCostCenter || isDivision || isLegalEntity ? (
        activeAccountTab === "structure" ? (
          isAccount ? (
            renderAccountTable()
          ) : (
            renderDefaultTable()
          )
        ) : isAccount ? (
          <AccountHierarchiesView accounts={accounts} />
        ) : isCostCenter ? (
          <CostCenterHierarchiesView costCenters={costCenters} />
        ) : isDivision ? (
          <DivisionHierarchiesView divisions={divisions} />
        ) : (
          <LegalEntityHierarchiesView legalEntities={legalEntities} />
        )
      ) : (
        renderDefaultTable()
      )}

      {(isAccount || isCostCenter || isDivision || isLegalEntity
        ? activeAccountTab === "structure"
        : true) && renderDrawer()}
    </div>
  );
}
