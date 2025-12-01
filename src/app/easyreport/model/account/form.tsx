// src/app/easyreport/model/account/form.tsx
"use client";

import React, { useState, FormEvent, useMemo } from "react";

export type AccountStatus = "ACTIVE" | "INACTIVE";
export type AccountKind = "MOVEMENT" | "TOTAL" | "FORMULA";

export type AccountFormValue = {
  id?: string;
  code: string;
  name: string;
  description?: string;
  parentId?: string | null;
  accountType: string; // "BS" | "PL" | "STATISTICAL" | "OFF_BALANCE"
  normalSign: "DEBIT" | "CREDIT";
  reportGroup?: string;
  isPosting: boolean;
  isCalculated: boolean;
  status: AccountStatus;
  formula?: string | null;
};

type ParentOption = {
  id: string;
  code: string;
  name: string;
};

type AccountFormProps = {
  initialValue?: Partial<AccountFormValue> | null;
  onSubmit: (value: AccountFormValue) => void | Promise<void>;
  onCancel: () => void;
  parentOptions: ParentOption[];
};

function inferKindFromFlags(
  isPosting: boolean | undefined,
  isCalculated: boolean | undefined
): AccountKind {
  if (isPosting) return "MOVEMENT";
  if (!isPosting && isCalculated) return "FORMULA";
  return "TOTAL";
}

function flagsFromKind(kind: AccountKind): {
  isPosting: boolean;
  isCalculated: boolean;
} {
  if (kind === "MOVEMENT") {
    return { isPosting: true, isCalculated: false };
  }
  if (kind === "FORMULA") {
    return { isPosting: false, isCalculated: true };
  }
  // TOTAL
  return { isPosting: false, isCalculated: false };
}

export const AccountForm: React.FC<AccountFormProps> = ({
  initialValue,
  onSubmit,
  onCancel,
  parentOptions,
}) => {
  const initialKind: AccountKind = inferKindFromFlags(
    initialValue?.isPosting,
    initialValue?.isCalculated
  );

  const [kind, setKind] = useState<AccountKind>(initialKind);
  const [form, setForm] = useState<AccountFormValue>({
    id: initialValue?.id,
    code: initialValue?.code ?? "",
    name: initialValue?.name ?? "",
    description: initialValue?.description ?? "",
    parentId:
      typeof initialValue?.parentId !== "undefined"
        ? initialValue?.parentId ?? null
        : null,
    accountType: initialValue?.accountType ?? "PL",
    normalSign: (initialValue?.normalSign as "DEBIT" | "CREDIT") ?? "DEBIT",
    reportGroup: initialValue?.reportGroup ?? "",
    isPosting: initialValue?.isPosting ?? false,
    isCalculated: initialValue?.isCalculated ?? false,
    status: initialValue?.status ?? "ACTIVE",
    formula: initialValue?.formula ?? "",
  });

  const handleChange =
    (field: keyof AccountFormValue) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const value = e.target.value;
      setForm((prev) => ({
        ...prev,
        [field]: value,
      }));
    };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const flags = flagsFromKind(kind);

    const payload: AccountFormValue = {
      ...form,
      ...flags,
    };

    await onSubmit(payload);
  };

  const sortedParentOptions = useMemo(
    () =>
      [...parentOptions].sort((a, b) => {
        if (a.code < b.code) return -1;
        if (a.code > b.code) return 1;
        return 0;
      }),
    [parentOptions]
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-xs text-slate-100">
      {/* Codice + Nome */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Codice
          </label>
          <input
            type="text"
            value={form.code}
            onChange={handleChange("code")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
            required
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
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
            required
          />
        </div>
      </div>

      {/* Descrizione */}
      <div>
        <label className="block text-[11px] font-medium text-slate-200">
          Descrizione
        </label>
        <textarea
          value={form.description ?? ""}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, description: e.target.value }))
          }
          rows={2}
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
        />
      </div>

      {/* Conto padre (drop-down solo conti di totalizzazione) */}
      <div>
        <label className="block text-[11px] font-medium text-slate-200">
          Conto padre (totale)
        </label>
        <select
          value={form.parentId ?? ""}
          onChange={(e) => {
            const value = e.target.value;
            setForm((prev) => ({
              ...prev,
              parentId: value === "" ? null : value,
            }));
          }}
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
        >
          <option value="">(Nessun padre)</option>
          {sortedParentOptions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code} · {p.name}
            </option>
          ))}
        </select>
        <p className="mt-1 text-[10px] text-slate-500">
          Sono mostrati solo i conti non di movimento (totali / formula).
        </p>
      </div>

      {/* Tipo conto, Segno, Report group, Stato */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Tipo conto
          </label>
          <select
            value={form.accountType}
            onChange={handleChange("accountType")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          >
            <option value="PL">Conto economico (PL)</option>
            <option value="BS">Stato patrimoniale (BS)</option>
            <option value="STATISTICAL">Statistico</option>
            <option value="OFF_BALANCE">Fuori bilancio</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Segno naturale
          </label>
          <select
            value={form.normalSign}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                normalSign: e.target.value as "DEBIT" | "CREDIT",
              }))
            }
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          >
            <option value="DEBIT">DEBIT</option>
            <option value="CREDIT">CREDIT</option>
          </select>
        </div>
      </div>

      {/* Report group + Stato */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Report group
          </label>
          <input
            type="text"
            value={form.reportGroup ?? ""}
            onChange={handleChange("reportGroup")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Stato
          </label>
          <select
            value={form.status}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                status: e.target.value as AccountStatus,
              }))
            }
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          >
            <option value="ACTIVE">Attivo</option>
            <option value="INACTIVE">Non attivo</option>
          </select>
        </div>
      </div>

      {/* Tipologia conto (Movimento / Totale / Formula) */}
      <div>
        <label className="block text-[11px] font-medium text-slate-200">
          Tipologia conto
        </label>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as AccountKind)}
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
        >
          <option value="MOVEMENT">Conto di movimento</option>
          <option value="TOTAL">Conto di totalizzazione</option>
          <option value="FORMULA">Formula</option>
        </select>
        <p className="mt-1 text-[10px] text-slate-500">
          La scelta qui controlla automaticamente i flag di movimento / formula.
        </p>
      </div>

      {/* Formula: visibile solo se Tipologia = Formula */}
      {kind === "FORMULA" && (
        <div>
          <label className="block text-[11px] font-medium text-slate-200">
            Formula
          </label>
          <input
            type="text"
            value={form.formula ?? ""}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, formula: e.target.value }))
            }
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
            placeholder="Es: 400000 + 410999_TOT - 700999_TOT"
          />
        </div>
      )}

      {/* Pulsanti */}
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
