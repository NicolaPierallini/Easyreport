"use client";

import React, { useMemo, useState } from "react";
import { useScenarios } from "@/hooks/useScenarios";
import { ScenarioForm } from "../../../model/scenario/form";
import SideDrawer from "./SideDrawer";
import GenericTable from "./GenericTable";

type Props = {
  dimConfig: any;
};

const ScenarioDimensionModule: React.FC<Props> = () => {
  const {
    scenarios,
    loading,
    error,
    addScenario,
    editScenario,
  } = useScenarios();

  const [search, setSearch] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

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
      scenarios.filter((row: any) => {
        if (!search) return true;
        const target = `${row.code} ${row.name} ${
          row.description ?? ""
        }`.toLowerCase();
        return target.includes(search.toLowerCase());
      }),
    [scenarios, search]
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
    ? (scenarios.find((r: any) => r.id === editingId) as any)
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
      {/* Header + pulsanti */}
      <div className="flex items-start justify-between gap-4">
        <div className="mt-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex h-2 w-2 rounded-full ${
                error ? "bg-red-400" : "bg-emerald-400"
              }`}
            />
            <span>
              Scenari collegati a Supabase
              {loading && " • caricamento in corso..."}
              {error && " • errore nel caricamento (vedi console)"}
            </span>
          </div>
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
            Nuovo scenario
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="mt-3 flex justify-end">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cerca per codice, nome, descrizione."
          className="w-full max-w-xs rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
        />
      </div>

      {/* Griglia */}
      <GenericTable
        rows={filteredRows}
        columns={columns}
        onEdit={openEdit}
        filterKey={search}
      />

      {/* Drawer */}
      <SideDrawer
        open={isDrawerOpen}
        onClose={closeDrawer}
        badge="Scenario"
        title={editingRow ? "Modifica scenario" : "Nuovo scenario"}
        subtitle={
          editingRow ? `${editingRow.code} · ${editingRow.name}` : undefined
        }
        widthClass="max-w-lg"
      >
        <ScenarioForm
          initialValue={initialValue}
          onSubmit={async (val) => {
            const input = {
              code: val.code,
              name: val.name,
              description: val.description ?? null,
              is_active: val.status === "ACTIVE",
            };

            if (editingRow) {
              await editScenario(editingRow.id, input);
            } else {
              await addScenario(input);
            }

            closeDrawer();
          }}
          onCancel={closeDrawer}
        />
      </SideDrawer>
    </>
  );
};

export default ScenarioDimensionModule;
