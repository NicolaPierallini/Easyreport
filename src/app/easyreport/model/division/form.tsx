// src/app/easyreport/model/division/form.tsx
"use client";

import React, { useState, FormEvent } from "react";

export type DivisionStatus = "ACTIVE" | "INACTIVE";

export type DivisionFormValue = {
  id?: string;
  code: string;
  name: string;
  description?: string;
  status: DivisionStatus;
};

type Props = {
  initialValue?: Partial<DivisionFormValue> | null;
  onSubmit: (value: DivisionFormValue) => void | Promise<void>;
  onCancel: () => void;
};

export const DivisionForm: React.FC<Props> = ({
  initialValue,
  onSubmit,
  onCancel,
}) => {
  const [form, setForm] = useState<DivisionFormValue>({
    id: initialValue?.id,
    code: initialValue?.code ?? "",
    name: initialValue?.name ?? "",
    description: initialValue?.description ?? "",
    status: initialValue?.status ?? "ACTIVE",
  });

  const handleChange =
    (field: keyof DivisionFormValue) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >
    ) => {
      const value = e.target.value;
      setForm((prev) => ({ ...prev, [field]: value }));
    };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-xs text-slate-100">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Codice
          </label>
          <input
            type="text"
            value={form.code}
            onChange={handleChange("code")}
            required
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Nome
          </label>
          <input
            type="text"
            value={form.name}
            onChange={handleChange("name")}
            required
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-medium text-slate-200">
          Descrizione
        </label>
        <textarea
          value={form.description ?? ""}
          onChange={handleChange("description")}
          rows={3}
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
        />
      </div>

      <div>
        <label className="block text-[11px] font-medium text-slate-200">
          Stato
        </label>
        <select
          value={form.status}
          onChange={handleChange("status")}
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
        >
          <option value="ACTIVE">Attiva</option>
          <option value="INACTIVE">Non attiva</option>
        </select>
      </div>

      <div className="mt-4 flex justify-between gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-[11px] text-slate-200 hover:bg-slate-900"
        >
          Annulla
        </button>
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-500"
        >
          Salva
        </button>
      </div>
    </form>
  );
};
