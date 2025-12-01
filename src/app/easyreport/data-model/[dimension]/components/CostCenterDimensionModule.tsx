"use client";

import React, { useMemo, useState } from "react";
import { useCostCenters } from "@/hooks/useCostCenters";
import { CostCenterForm } from "../../../model/cost-center/form";
import CostCenterHierarchiesView from "../../../model/cost-center/hierarchies/CostCenterHierarchiesView";
import SideDrawer from "./SideDrawer";
import GenericTable from "./GenericTable";

type Props = {
  dimConfig: any;
};

const CostCenterDimensionModule: React.FC<Props> = () => {
  const {
    costCenters,
    loading: costCentersLoading,
    error: costCentersError,
    addCostCenter,
    editCostCenter,
  } = useCostCenters();

  const [search, setSearch] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"structure" | "hierarchies">(
    "structure"
  );

  // colonne = tutti i campi presenti nel form dei centri di costo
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
      costCenters.filter((row: any) => {
        if (!search) return true;
        const target = `${row.code} ${row.name} ${
          row.description ?? ""
        }`.toLowerCase();
        return target.includes(search.toLowerCase());
      }),
    [costCenters, search]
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
    ? (costCenters.find((r: any) => r.id === editingId) as any)
    : undefined;

  const initialValue = editingRow
    ? {
        id: editingRow.id,
        code: editingRow.code,
        name: editingRow.name,
        description: editingRow.description ?? "",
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
            Centri di costo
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
              Nuovo centro di costo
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
                  costCentersError ? "bg-red-400" : "bg-emerald-400"

                }`}
              />
              <span>
                Centri di costo collegati a Supabase
                {costCentersLoading && " • caricamento in corso..."}
                {costCentersError && " • errore nel caricamento (vedi console)"}
              </span>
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
        <CostCenterHierarchiesView costCenters={costCenters} />
      )}

      {/* Drawer */}
      <SideDrawer
        open={isDrawerOpen && activeTab === "structure"}
        onClose={closeDrawer}
        badge="Centri di costo"
        title={
          editingRow
            ? "Modifica centro di costo"
            : "Nuovo centro di costo"
        }
        subtitle={
          editingRow ? `${editingRow.code} · ${editingRow.name}` : undefined
        }
        widthClass="max-w-lg"
      >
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
      </SideDrawer>
    </>
  );
};

export default CostCenterDimensionModule;
