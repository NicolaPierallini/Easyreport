// src/app/easyreport/closing-rules/page.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { mockClosingRuleModels } from './mockData';
import { ClosingRuleType } from './types';

const typeLabelMap: Record<ClosingRuleType, string> = {
  AUTOMATIC_ADJUSTMENTS: 'Automatic Adjustments',
  ALLOCATION_RULES: 'Allocation Rules',
};

export default function ClosingRulesPage() {
  const router = useRouter();
  const [search, setSearch] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<'ALL' | ClosingRuleType>('ALL');

  const filteredModels = mockClosingRuleModels.filter((model) => {
    const matchesSearch =
      model.code.toLowerCase().includes(search.toLowerCase()) ||
      model.description.toLowerCase().includes(search.toLowerCase());

    const matchesType = typeFilter === 'ALL' ? true : model.type === typeFilter;

    return matchesSearch && matchesType;
  });

  return (
    <div className="flex flex-col gap-6 p-6">
    
      {/* TEST MESSAGE */}
        <div className="p-3 rounded-lg bg-indigo-700/30 text-indigo-200 text-sm">
          <strong>TEST:</strong> Stai vedendo la lista CORRETTA delle regole di closing.
        </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">Modelli di closing</h1>
          <p className="mt-1 text-sm text-slate-400">
            Gestisci i modelli di regole per automatic adjustments e allocation rules.
          </p>
        </div>

        <button
          onClick={() => router.push('/easyreport/closing-rules/new')}
          className="inline-flex items-center rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600"
        >
          + Nuovo modello
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 rounded-xl bg-slate-900/60 p-4">
        <div className="flex-1 min-w-[200px]">
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-400">
            Search
          </label>
          <input
            type="text"
            placeholder="Search by code or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="w-56">
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-400">
            Type
          </label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="ALL">All types</option>
            <option value="AUTOMATIC_ADJUSTMENTS">Automatic Adjustments</option>
            <option value="ALLOCATION_RULES">Allocation Rules</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/60">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-900/70">
            <tr className="text-left text-xs font-medium uppercase tracking-wide text-slate-400">
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Last Modified</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredModels.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-6 text-center text-sm text-slate-500"
                >
                  No closing rule models found. Try changing the filters or create a new
                  model.
                </td>
              </tr>
            )}

            {filteredModels.map((model) => (
              <tr
                key={model.id}
                className="cursor-pointer border-t border-slate-800/80 bg-slate-950/40 text-slate-100 hover:bg-slate-900/70"
                onClick={() => router.push(`/easyreport/closing-rules/${model.id}`)}
              >
                <td className="px-4 py-3 align-middle">
                  <span className="font-mono text-xs bg-slate-900 px-2 py-1 rounded-md border border-slate-700">
                    {model.code}
                  </span>
                </td>
                <td className="px-4 py-3 align-middle">
                  {model.description}
                </td>
                <td className="px-4 py-3 align-middle">
                  <span className="inline-flex items-center rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-100">
                    {typeLabelMap[model.type]}
                  </span>
                </td>
                <td className="px-4 py-3 align-middle text-slate-400">
                  {new Date(model.lastModified).toLocaleString()}
                </td>
                <td
                  className="px-4 py-3 align-middle text-right"
                  onClick={(e) => e.stopPropagation()} // evita doppio navigation
                >
                  <Link
                    href={`/easyreport/closing-rules/${model.id}`}
                    className="text-xs font-medium text-blue-400 hover:text-blue-300"
                  >
                    Edit
                  </Link>
                  {/* Placeholder per Duplicate/Delete in futuro */}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
