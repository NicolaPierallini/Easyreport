"use client";

import React, { useState, useEffect } from "react";

export type ScenarioFormValue = {
  id?: string;
  code: string;
  name: string;
  description?: string;
  status: "ACTIVE" | "INACTIVE";
};

type Props = {
  initialValue?: ScenarioFormValue;
  onSubmit: (val: ScenarioFormValue) => Promise<void> | void;
  onCancel: () => void;
};

export const ScenarioForm: React.FC<Props> = ({
  initialValue,
  onSubmit,
  onCancel,
}) => {
  const [value, setValue] = useState<ScenarioFormValue>({
    code: "",
    name: "",
    description: "",
    status: "ACTIVE",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialValue) {
      setValue({
        code: initialValue.code,
        name: initialValue.name,
        description: initialValue.description ?? "",
        status: initialValue.status,
        id: initialValue.id,
      });
    }
  }, [initialValue]);

  const handleChange =
    (field: keyof ScenarioFormValue) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValue((prev) => ({
        ...prev,
        [field]: e.target.value,
      }));
    };

  const handleStatusChange = (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    setValue((prev) => ({
      ...prev,
      status: e.target.value as "ACTIVE" | "INACTIVE",
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(value);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 text-xs text-slate-100"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">
            Codice
          </label>
          <input
            value={value.code}
            onChange={handleChange("code")}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs"
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">
            Nome
          </label>
          <input
            value={value.name}
            onChange={handleChange("name")}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs"
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">
            Stato
          </label>
          <select
            value={value.status}
            onChange={handleStatusChange}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs"
          >
            <option value="ACTIVE">Attivo</option>
            <option value="INACTIVE">Inattivo</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-[11px] text-slate-400">
          Descrizione
        </label>
        <textarea
          value={value.description ?? ""}
          onChange={handleChange("description")}
          rows={3}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs"
        />
      </div>

      <div className="mt-2 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-100 hover:bg-slate-900"
        >
          Annulla
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
        >
          {saving ? "Salvataggio..." : "Salva"}
        </button>
      </div>
    </form>
  );
};
