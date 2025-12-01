// src/app/easyreport/model/legal-entity/form.tsx
"use client";

import React, { useState, FormEvent } from "react";

export type LegalEntityStatus = "ACTIVE" | "INACTIVE";

export type LegalEntityFormValue = {
  id?: string;
  code: string;
  name: string;
  legal_name?: string;
  description?: string;
  country_code: string;
  currency_code: string;
  entity_type: "HOLDING" | "OPERATING" | "BRANCH" | "SPV" | "JV";
  legal_form?: string;
  tax_id?: string;
  registration_number?: string;
  consolidation_method: "FULL" | "PROPORTIONATE" | "EQUITY" | "NONE";
  ownership_percentage: number;
  parent_legal_entity_code?: string;
  primary_gaap: "IFRS" | "LOCAL_GAAP" | "US_GAAP" | "OTHER";
  incorporation_date?: string;  // "YYYY-MM-DD"
  deactivation_date?: string;   // "YYYY-MM-DD"
  status: LegalEntityStatus;
};

type Props = {
  initialValue?: Partial<LegalEntityFormValue> | null;
  parentOptions?: { code: string; name: string }[];
  onSubmit: (value: LegalEntityFormValue) => void | Promise<void>;
  onCancel: () => void;
};

export const LegalEntityForm: React.FC<Props> = ({
  initialValue,
  parentOptions = [],
  onSubmit,
  onCancel,
}) => {
  const [form, setForm] = useState<LegalEntityFormValue>({
    id: initialValue?.id,
    code: initialValue?.code ?? "",
    name: initialValue?.name ?? "",
    legal_name: initialValue?.legal_name ?? "",
    description: initialValue?.description ?? "",
    country_code: initialValue?.country_code ?? "IT",
    currency_code: initialValue?.currency_code ?? "EUR",
    entity_type: initialValue?.entity_type ?? "OPERATING",
    legal_form: initialValue?.legal_form ?? "",
    tax_id: initialValue?.tax_id ?? "",
    registration_number: initialValue?.registration_number ?? "",
    consolidation_method:
      initialValue?.consolidation_method ?? "FULL",
    ownership_percentage:
      initialValue?.ownership_percentage ?? 100.0,
    parent_legal_entity_code:
      initialValue?.parent_legal_entity_code ?? "",
    primary_gaap: initialValue?.primary_gaap ?? "IFRS",
    incorporation_date: initialValue?.incorporation_date ?? "",
    deactivation_date: initialValue?.deactivation_date ?? "",
    status: initialValue?.status ?? "ACTIVE",
  });

  const handleChange =
    (field: keyof LegalEntityFormValue) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >
    ) => {
      const value =
        field === "ownership_percentage"
          ? Number(e.target.value || 0)
          : e.target.value;
      setForm((prev) => ({ ...prev, [field]: value as any }));
    };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(form);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 text-xs text-slate-100"
    >
      {/* Identificazione */}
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
            Nome (business)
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
          Ragione sociale legale
        </label>
        <input
          type="text"
          value={form.legal_name ?? ""}
          onChange={handleChange("legal_name")}
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
        />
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

      {/* Dati giuridici / fiscali */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Paese (ISO 2)
          </label>
          <input
            type="text"
            maxLength={2}
            value={form.country_code}
            onChange={handleChange("country_code")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 uppercase"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Valuta (ISO 3)
          </label>
          <input
            type="text"
            maxLength={3}
            value={form.currency_code}
            onChange={handleChange("currency_code")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 uppercase"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Tipo entità
          </label>
          <select
            value={form.entity_type}
            onChange={handleChange("entity_type")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
          >
            <option value="HOLDING">Holding</option>
            <option value="OPERATING">Operativa</option>
            <option value="BRANCH">Branch</option>
            <option value="SPV">SPV</option>
            <option value="JV">Joint Venture</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Forma giuridica
          </label>
          <input
            type="text"
            value={form.legal_form ?? ""}
            onChange={handleChange("legal_form")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Tax ID / VAT
          </label>
          <input
            type="text"
            value={form.tax_id ?? ""}
            onChange={handleChange("tax_id")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Registro imprese / Company reg.
          </label>
          <input
            type="text"
            value={form.registration_number ?? ""}
            onChange={handleChange("registration_number")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          />
        </div>
      </div>

      {/* Consolidamento */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Metodo di consolidamento
          </label>
          <select
            value={form.consolidation_method}
            onChange={handleChange("consolidation_method")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
          >
            <option value="FULL">Full</option>
            <option value="PROPORTIONATE">Proporzionale</option>
            <option value="EQUITY">Equity</option>
            <option value="NONE">Nessuno</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            % partecipazione
          </label>
          <input
            type="number"
            step="0.01"
            min={0}
            max={100}
            value={form.ownership_percentage}
            onChange={handleChange("ownership_percentage")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            GAAP principale
          </label>
          <select
            value={form.primary_gaap}
            onChange={handleChange("primary_gaap")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
          >
            <option value="IFRS">IFRS</option>
            <option value="LOCAL_GAAP">Local GAAP</option>
            <option value="US_GAAP">US GAAP</option>
            <option value="OTHER">Altro</option>
          </select>
        </div>
      </div>

      {/* Parent entity */}
      <div>
        <label className="block text-[11px] font-medium text-slate-200">
          Capogruppo diretta (Legal Entity)
        </label>
        <select
          value={form.parent_legal_entity_code ?? ""}
          onChange={handleChange("parent_legal_entity_code")}
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
        >
          <option value="">(Nessuna)</option>
          {parentOptions.map((p) => (
            <option key={p.code} value={p.code}>
              {p.code} · {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Date & stato */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Data costituzione
          </label>
          <input
            type="date"
            value={form.incorporation_date ?? ""}
            onChange={handleChange("incorporation_date")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Data fine validità
          </label>
          <input
            type="date"
            value={form.deactivation_date ?? ""}
            onChange={handleChange("deactivation_date")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Stato
          </label>
          <select
            value={form.status}
            onChange={handleChange("status")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
          >
            <option value="ACTIVE">Attiva</option>
            <option value="INACTIVE">Non attiva</option>
          </select>
        </div>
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
