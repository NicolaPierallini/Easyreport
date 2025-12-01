"use client";

import React, { useMemo, useState } from "react";
import { useLegalEntities } from "@/hooks/useLegalEntities";
import { LegalEntityForm } from "../../../model/legal-entity/form";
import LegalEntityHierarchiesView from "../../../model/legal-entity/hierarchies/LegalEntityHierarchiesView";
import SideDrawer from "./SideDrawer";
import GenericTable from "./GenericTable";

type Props = {
  dimConfig: any;
};

const LegalEntityDimensionModule: React.FC<Props> = () => {
  const {
    legalEntities,
    loading: legalEntitiesLoading,
    error: legalEntitiesError,
    addLegalEntity,
    editLegalEntity,
  } = useLegalEntities();

  const [search, setSearch] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"structure" | "hierarchies">(
    "structure"
  );

  const columns = useMemo(
    () => [
      {
        key: "code",
        label: "Codice",
        field: "code",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "name",
        label: "Nome",
        field: "name",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "legal_name",
        label: "Ragione sociale",
        field: "legal_name",
        sortable: true,
        type: "string" as const,
        defaultVisible: false,
      },
      {
        key: "country_code",
        label: "Paese",
        field: "country_code",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "currency_code",
        label: "Valuta",
        field: "currency_code",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "entity_type",
        label: "Tipo entità",
        field: "entity_type",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "legal_form",
        label: "Forma giuridica",
        field: "legal_form",
        sortable: true,
        type: "string" as const,
        defaultVisible: false,
      },
      {
        key: "tax_id",
        label: "Tax ID",
        field: "tax_id",
        sortable: true,
        type: "string" as const,
        defaultVisible: false,
      },
      {
        key: "registration_number",
        label: "N. registrazione",
        field: "registration_number",
        sortable: true,
        type: "string" as const,
        defaultVisible: false,
      },
      {
        key: "consolidation_method",
        label: "Cons. method",
        field: "consolidation_method",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "ownership_percentage",
        label: "% possesso",
        field: "ownership_percentage",
        sortable: true,
        type: "number" as const,
      },
      {
        key: "parent_legal_entity_code",
        label: "Parent LE",
        field: "parent_legal_entity_code",
        sortable: true,
        type: "string" as const,
        defaultVisible: false,
      },
      {
        key: "primary_gaap",
        label: "GAAP",
        field: "primary_gaap",
        sortable: true,
        type: "string" as const,
      },
      {
        key: "incorporation_date",
        label: "Incorporazione",
        field: "incorporation_date",
        sortable: true,
        type: "date" as const,
        defaultVisible: false,
      },
      {
        key: "deactivation_date",
        label: "Disattivazione",
        field: "deactivation_date",
        sortable: true,
        type: "date" as const,
        defaultVisible: false,
      },
      {
        key: "is_active",
        label: "Stato",
        field: "is_active",
        sortable: true,
        type: "status" as const,
      },
      {
        key: "description",
        label: "Descrizione",
        field: "description",
        sortable: true,
        type: "string" as const,
      },
    ],
    []
  );

  const filteredRows = useMemo(
    () =>
      legalEntities.filter((row: any) => {
        if (!search) return true;
        const target = `
          ${row.code}
          ${row.name}
          ${row.legal_name ?? ""}
          ${row.country_code ?? ""}
          ${row.currency_code ?? ""}
          ${row.entity_type ?? ""}
          ${row.description ?? ""}
        `
          .replace(/\s+/g, " ")
          .toLowerCase();
        return target.includes(search.toLowerCase());
      }),
    [legalEntities, search]
  );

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

  const editingRow = editingId
    ? (legalEntities.find((r: any) => r.id === editingId) as any)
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
        ownership_percentage: Number(
          editingRow.ownership_percentage ?? 100.0
        ),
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
    <>
      {/* Tabs + pulsanti */}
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
            Legal Entity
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
              Nuova Legal Entity
            </button>
          )}
        </div>
      </div>

      {/* Barra info + search (solo struttura) */}
      {activeTab === "structure" && (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-3 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-2 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-2 w-2 rounded-full ${
                  legalEntitiesError ? "bg-red-400" : "bg-emerald-400"
                }`}
              />
              <span>
                Legal Entity collegate a Supabase
                {legalEntitiesLoading && " • caricamento in corso..."}
                {legalEntitiesError &&
                  " • errore nel caricamento (vedi console)"}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 md:items-end">
            <div className="flex items-center gap-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cerca per codice, nome, descrizione..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 md:w-80"
              />
            </div>
          </div>
        </div>
      )}

      {/* Contenuto principale */}
      {activeTab === "structure" ? (
        <GenericTable
          rows={filteredRows}
          columns={columns}
          onEdit={openEdit}
          filterKey={search}
        />
      ) : (
        <LegalEntityHierarchiesView legalEntities={legalEntities} />
      )}

      {/* Drawer */}
      <SideDrawer
        open={isDrawerOpen && activeTab === "structure"}
        onClose={closeDrawer}
        badge="Legal Entity"
        title={
          editingRow ? "Modifica Legal Entity" : "Nuova Legal Entity"
        }
        subtitle={
          editingRow ? `${editingRow.code} · ${editingRow.name}` : undefined
        }
        widthClass="max-w-3xl"
      >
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
                val.incorporation_date && val.incorporation_date !== ""
                  ? val.incorporation_date
                  : null,
              deactivation_date:
                val.deactivation_date && val.deactivation_date !== ""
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
      </SideDrawer>
    </>
  );
};

export default LegalEntityDimensionModule;
