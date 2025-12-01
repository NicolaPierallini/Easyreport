"use client";

import React, { useMemo, useState } from "react";
import GenericTable from "./GenericTable";

type Props = {
  dimConfig: any;
};

const GenericDimensionModule: React.FC<Props> = ({ dimConfig }) => {
  const [search, setSearch] = useState("");

  const rows = useMemo(
    () => [
      {
        id: "X1",
        code: `${dimConfig.code}_001`,
        name: `${dimConfig.label} di esempio 1`,
        description: "Riga di esempio a solo scopo UI.",
        is_active: true,
      },
      {
        id: "X2",
        code: `${dimConfig.code}_002`,
        name: `${dimConfig.label} di esempio 2`,
        description: "Un altro elemento di test.",
        is_active: false,
      },
    ],
    [dimConfig.code, dimConfig.label]
  );

  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        if (!search) return true;
        const target = `${row.code} ${row.name} ${
          row.description ?? ""
        }`.toLowerCase();
        return target.includes(search.toLowerCase());
      }),
    [rows, search]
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

  const openEdit = (id: string) => {
    console.info("Edit mock row", id);
  };

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="mt-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-amber-400" />
            <span>
              Mock data in memoria • Nessuna persistenza a database per
              questa dimensione.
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
        </div>
      </div>

      <div className="flex justify-end">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cerca per codice, nome, descrizione."
          className="w-full max-w-xs rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
        />
      </div>

      <GenericTable
        rows={filteredRows}
        columns={columns}
        onEdit={openEdit}
        filterKey={search}
      />
    </>
  );
};

export default GenericDimensionModule;
