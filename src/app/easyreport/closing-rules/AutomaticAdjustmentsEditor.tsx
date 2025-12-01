"use client";

import React from "react";
import {
  AutomaticAdjustmentRule,
  AdjustmentMode,
  PovDimensionKey,
  PovSelection,
  PovSelectionMode,
  PovDimensionSelection,
} from "./types";
import { createEmptyAutomaticRule } from "./api";

/* ------------------------------------------------------------------
 * Mock metadati dimensioni / gerarchie
 * ---------------------------------------------------------------- */

const DIMENSION_LABELS: Record<PovDimensionKey, string> = {
  LEGAL_ENTITY: "Legal Entity",
  ACCOUNT: "Piano dei conti",
  COST_CENTER: "Centro di costo",
  DIVISION: "Divisione",
};

const MODE_LABELS: Record<PovSelectionMode, string> = {
  ALL: "Tutti gli elementi",
  HIERARCHY: "Gerarchia",
  LIST: "Elenco",
};

const POV_DIMENSIONS: PovDimensionKey[] = [
  "LEGAL_ENTITY",
  "ACCOUNT",
  "COST_CENTER",
  "DIVISION",
];

// Gerarchie disponibili per dimensione
const MOCK_HIERARCHIES: Record<
  PovDimensionKey,
  { id: string; name: string }[]
> = {
  LEGAL_ENTITY: [
    { id: "LE_GROUP", name: "Per gruppo legale" },
    { id: "LE_REGION", name: "Per regione" },
  ],
  ACCOUNT: [
    { id: "P&L", name: "Conto Economico" },
    { id: "BS", name: "Stato Patrimoniale" },
  ],
  COST_CENTER: [
    { id: "CC_FUNC", name: "Per funzione" },
    { id: "CC_PLANT", name: "Per stabilimento" },
  ],
  DIVISION: [
    { id: "DIV_LINE", name: "Per linea di business" },
    { id: "DIV_MARKET", name: "Per mercato" },
  ],
};

type HierNode = {
  id: string;
  name: string;
  children?: HierNode[];
};

// Alberi per ogni gerarchia (key = hierarchyId)
const MOCK_HIERARCHY_TREES: Record<string, HierNode[]> = {
  LE_GROUP: [
    {
      id: "GRP_EU",
      name: "EU Group",
      children: [
        { id: "LE_IT01", name: "Italy S.p.A." },
        { id: "LE_FR01", name: "France S.A." },
      ],
    },
    {
      id: "GRP_US",
      name: "US Group",
      children: [{ id: "LE_US01", name: "US Inc." }],
    },
  ],
  LE_REGION: [
    {
      id: "REG_EMEA",
      name: "EMEA",
      children: [
        { id: "LE_IT01", name: "Italy S.p.A." },
        { id: "LE_FR01", name: "France S.A." },
      ],
    },
    {
      id: "REG_APAC",
      name: "APAC",
      children: [{ id: "LE_SG01", name: "Singapore Ltd." }],
    },
  ],
  "P&L": [
    {
      id: "REV",
      name: "Ricavi",
      children: [
        { id: "400000", name: "Ricavi vendite prodotti" },
        { id: "400010", name: "Ricavi vendite servizi" },
      ],
    },
    {
      id: "COGS",
      name: "Cost of goods sold",
      children: [{ id: "500000", name: "Costo del venduto" }],
    },
  ],
  BS: [
    {
      id: "ASSETS",
      name: "Attività",
      children: [
        { id: "110000", name: "Immobilizzazioni" },
        { id: "120000", name: "Crediti commerciali" },
      ],
    },
    {
      id: "LIAB",
      name: "Passività",
      children: [{ id: "210000", name: "Debiti verso fornitori" }],
    },
  ],
  CC_FUNC: [
    {
      id: "F_CORP",
      name: "Funzioni corporate",
      children: [
        { id: "CC_FIN", name: "Finance" },
        { id: "CC_IT", name: "IT" },
      ],
    },
    {
      id: "F_OPS",
      name: "Operations",
      children: [{ id: "CC_PLANT", name: "Plant" }],
    },
  ],
  CC_PLANT: [
    {
      id: "PLANTS",
      name: "Stabilimenti",
      children: [
        { id: "PL_MIL", name: "Plant Milano" },
        { id: "PL_ROM", name: "Plant Roma" },
      ],
    },
  ],
  DIV_LINE: [
    {
      id: "DIV_A",
      name: "Divisione A",
      children: [{ id: "DIV_A_SW", name: "Software A" }],
    },
    {
      id: "DIV_B",
      name: "Divisione B",
      children: [{ id: "DIV_B_SVC", name: "Services B" }],
    },
  ],
  DIV_MARKET: [
    {
      id: "DIV_EMEA",
      name: "EMEA",
      children: [
        { id: "DIV_EMEA_SW", name: "EMEA Software" },
        { id: "DIV_EMEA_SVC", name: "EMEA Services" },
      ],
    },
    {
      id: "DIV_US",
      name: "Nord America",
      children: [{ id: "DIV_US_ALL", name: "US All business" }],
    },
  ],
};

// Elementi “flat” per selezione LIST
const MOCK_ELEMENTS: Record<
  PovDimensionKey,
  { id: string; name: string }[]
> = {
  LEGAL_ENTITY: [
    { id: "IT01", name: "Italy S.p.A." },
    { id: "FR01", name: "France S.A." },
    { id: "US01", name: "US Inc." },
  ],
  ACCOUNT: [
    { id: "400000", name: "Ricavi vendite prodotti" },
    { id: "400010", name: "Ricavi vendite servizi" },
    { id: "400020", name: "Ricavi altri" },
    { id: "401000", name: "Sconti e abbuoni passivi" },
    { id: "410000", name: "Variazioni rimanenze prodotti" },
    { id: "420000", name: "Altri ricavi operativi" },
    { id: "500000", name: "Costo del venduto" },
    { id: "510000", name: "Costi personale diretto" },
    { id: "520000", name: "Costi personale indiretto" },
    { id: "530000", name: "Altri costi operativi" },
  ],
  COST_CENTER: [
    { id: "CC_FIN", name: "Finance" },
    { id: "CC_IT", name: "IT" },
    { id: "CC_SALES", name: "Sales" },
  ],
  DIVISION: [
    { id: "DIV_CONS", name: "Consulting" },
    { id: "DIV_SW", name: "Software" },
    { id: "DIV_SVC", name: "Services" },
  ],
};

/* ------------------------------------------------------------------
 * Helper: summary strutturato del PoV (per tooltip e riquadri)
 * ---------------------------------------------------------------- */

type PovDimSummary = {
  dim: PovDimensionKey;
  title: string;
  lines: string[];
};

function flattenHierarchyNodes(rootNodes: HierNode[]): Map<string, HierNode> {
  const map = new Map<string, HierNode>();
  const visit = (nodes: HierNode[]) => {
    for (const n of nodes) {
      map.set(n.id, n);
      if (n.children) visit(n.children);
    }
  };
  visit(rootNodes);
  return map;
}

function getPovSummaryData(rule: AutomaticAdjustmentRule): PovDimSummary[] {
  const pov = rule.pov as PovSelection | undefined;
  if (!pov || Object.keys(pov).length === 0) {
    // comunque restituisco le 4 dimensioni, marcate come non impostate
    return POV_DIMENSIONS.map((dim) => ({
      dim,
      title: DIMENSION_LABELS[dim],
      lines: ["(non impostato)"],
    }));
  }

  const result: PovDimSummary[] = [];

  for (const dim of POV_DIMENSIONS) {
    const sel = pov[dim] as PovDimensionSelection | undefined;
    const title = DIMENSION_LABELS[dim];

    if (!sel) {
      result.push({
        dim,
        title,
        lines: ["(non impostato)"],
      });
      continue;
    }

    if (sel.mode === "ALL") {
      result.push({
        dim,
        title,
        lines: ["Tutti gli elementi"],
      });
    } else if (sel.mode === "LIST") {
      const elements = sel.elements ?? [];
      if (elements.length === 0) {
        result.push({
          dim,
          title,
          lines: ["Elenco vuoto (nessun elemento selezionato)"],
        });
      } else {
        const dict = new Map(
          MOCK_ELEMENTS[dim].map((e) => [e.id, e.name] as const)
        );
        const lines = elements.map((id) => {
          const name = dict.get(id) ?? "(descrizione non trovata)";
          return `${id} — ${name}`;
        });
        result.push({
          dim,
          title,
          lines: ["Modalità: elenco", "Elementi selezionati:", ...lines],
        });
      }
    } else if (sel.mode === "HIERARCHY") {
      const hierId = sel.hierarchyId;
      const nodeIds = sel.nodeIds ?? [];
      if (!hierId) {
        result.push({
          dim,
          title,
          lines: ["Modalità: gerarchia", "Gerarchia non selezionata"],
        });
      } else {
        const hierName =
          MOCK_HIERARCHIES[dim]?.find((h) => h.id === hierId)?.name ?? hierId;
        const roots = MOCK_HIERARCHY_TREES[hierId] ?? [];
        const idx = flattenHierarchyNodes(roots);

        if (nodeIds.length === 0) {
          result.push({
            dim,
            title,
            lines: [
              "Modalità: gerarchia",
              `Gerarchia: ${hierName}`,
              "Nessun nodo selezionato",
            ],
          });
        } else {
          const lines = nodeIds.map((id) => {
            const node = idx.get(id);
            const name = node?.name ?? "(nodo non trovato)";
            return `${name} (${id})`;
          });
          result.push({
            dim,
            title,
            lines: [
              "Modalità: gerarchia",
              `Gerarchia: ${hierName}`,
              "Nodi selezionati:",
              ...lines,
            ],
          });
        }
      }
    }
  }

  return result;
}

/* ------------------------------------------------------------------
 * Editor principale
 * ---------------------------------------------------------------- */

type Props = {
  rules: AutomaticAdjustmentRule[];
  onChange: (rules: AutomaticAdjustmentRule[]) => void;
};

export default function AutomaticAdjustmentsEditor({ rules, onChange }: Props) {
  const sorted = [...rules].sort((a, b) => a.order - b.order);

  const [expandedById, setExpandedById] = React.useState<Record<string, boolean>>(
    {}
  );

  // Modal "Dato da rettificare"
  const [povModalRuleId, setPovModalRuleId] = React.useState<string | null>(
    null
  );
  const [povDraft, setPovDraft] = React.useState<PovSelection | null>(null);
  const [povActiveDim, setPovActiveDim] =
    React.useState<PovDimensionKey>("LEGAL_ENTITY");

  // Modal "Tipo trattamento"
  const [treatmentModalRuleId, setTreatmentModalRuleId] =
    React.useState<string | null>(null);
  const [treatmentDraft, setTreatmentDraft] = React.useState<{
    mode: AdjustmentMode;
    targetAccount: string;
    targetEntity?: string;
    value: number | null;
    expression?: string;
  } | null>(null);

  const isExpanded = (id: string) => expandedById[id] ?? true;

  const toggleExpanded = (id: string) => {
    setExpandedById((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  const updateRule = (id: string, patch: Partial<AutomaticAdjustmentRule>) => {
    onChange(rules.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRule = (id: string) => {
    onChange(rules.filter((r) => r.id !== id));
  };

  const addRule = () => {
    const nextOrder = rules.length ? Math.max(...rules.map((r) => r.order)) + 1 : 1;
    const newRule = createEmptyAutomaticRule(nextOrder);
    onChange([...rules, newRule]);
  };

  const moveRule = (id: string, direction: "up" | "down") => {
    const idx = sorted.findIndex((r) => r.id === id);
    if (idx < 0) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;

    const copy = [...sorted];
    const tmp = copy[idx].order;
    copy[idx].order = copy[targetIdx].order;
    copy[targetIdx].order = tmp;

    onChange(copy);
  };

  const handleModeChange = (mode: AdjustmentMode) => {
    if (!treatmentDraft) return;
    if (mode === "EXPRESSION") {
      setTreatmentDraft((prev) =>
        prev
          ? { ...prev, mode, value: null, expression: prev.expression ?? "" }
          : prev
      );
    } else {
      setTreatmentDraft((prev) =>
        prev ? { ...prev, mode, value: prev.value ?? 0, expression: undefined } : prev
      );
    }
  };

  /* ----------------- Apertura / chiusura modali ----------------- */

  const openPovModal = (rule: AutomaticAdjustmentRule) => {
    setPovModalRuleId(rule.id);
    setPovDraft((rule.pov as PovSelection) ?? {});
    setPovActiveDim("LEGAL_ENTITY");
  };

  const openTreatmentModal = (rule: AutomaticAdjustmentRule) => {
    setTreatmentModalRuleId(rule.id);
    setTreatmentDraft({
      mode: rule.mode,
      targetAccount: rule.targetAccount,
      targetEntity: rule.targetEntity,
      value: rule.value,
      expression: rule.expression,
    });
  };

  const closePovModal = () => {
    setPovModalRuleId(null);
    setPovDraft(null);
  };

  const closeTreatmentModal = () => {
    setTreatmentModalRuleId(null);
    setTreatmentDraft(null);
  };

  const confirmPovModal = () => {
    if (!povModalRuleId) return;
    updateRule(povModalRuleId, { pov: povDraft ?? {} });
    closePovModal();
  };

  const confirmTreatmentModal = () => {
    if (!treatmentModalRuleId || !treatmentDraft) return;
    updateRule(treatmentModalRuleId, {
      mode: treatmentDraft.mode,
      targetAccount: treatmentDraft.targetAccount,
      targetEntity: treatmentDraft.targetEntity,
      value: treatmentDraft.value,
      expression: treatmentDraft.expression,
    });
    closeTreatmentModal();
  };

  /* ----------------- Helpers PoV draft (per modal) ----------------- */

  const getDimSelectionFromDraft = (
    dim: PovDimensionKey
  ): PovDimensionSelection => {
    return (povDraft?.[dim] as PovDimensionSelection | undefined) ?? {
      mode: "ALL",
    };
  };

  const updateDimSelectionInDraft = (
    dim: PovDimensionKey,
    sel: PovDimensionSelection
  ) => {
    setPovDraft((prev) => ({
      ...(prev ?? {}),
      [dim]: sel,
    }));
  };

  return (
    <>
      <div className="space-y-3">
        {sorted.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-700 bg-slate-900/60 p-3 text-xs text-slate-400">
            Nessuna regola definita. Aggiungi la prima regola di automatic
            adjustment.
          </div>
        )}

        {sorted.map((rule, index) => {
          return (
            <div
              key={rule.id}
              className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-3"
            >
              {/* HEADER REGOLA */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    {/* Badge regola con tooltip PoV */}
                    <RulePovBadge
                      rule={rule}
                      index={index}
                      expanded={isExpanded(rule.id)}
                      onClick={() => toggleExpanded(rule.id)}
                    />

                    <input
                      type="text"
                      value={rule.name}
                      onChange={(e) =>
                        updateRule(rule.id, { name: e.target.value })
                      }
                      className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      placeholder="Nome regola"
                    />
                  </div>

                  <textarea
                    value={rule.description ?? ""}
                    onChange={(e) =>
                      updateRule(rule.id, { description: e.target.value })
                    }
                    className="mt-2 w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    placeholder="Descrizione / logica funzionale della regola"
                    rows={2}
                  />
                </div>

                <div className="flex flex-col items-end gap-2">
                  <label className="flex items-center gap-1 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={rule.active}
                      onChange={(e) =>
                        updateRule(rule.id, { active: e.target.checked })
                      }
                      className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900"
                    />
                    Attiva
                  </label>

                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => moveRule(rule.id, "up")}
                      className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveRule(rule.id, "down")}
                      className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRule(rule.id)}
                      className="rounded-md border border-rose-700/60 bg-rose-900/20 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-900/40"
                    >
                      Elimina
                    </button>
                  </div>
                </div>
              </div>

              {/* DETTAGLI: BOTTONI + RIQUADRI POV + COMMENTO */}
              {isExpanded(rule.id) && (
                <div className="space-y-3">
                  {/* Pulsanti che aprono le modali */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openPovModal(rule)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-800"
                    >
                      Dato da rettificare
                    </button>

                    <button
                      type="button"
                      onClick={() => openTreatmentModal(rule)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-800"
                    >
                      Tipo trattamento
                    </button>
                  </div>

                  {/* 4 riquadri di sintesi del PoV */}
                  <PovSummaryGrid rule={rule} />

                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Commento / note operative
                    </label>
                    <input
                      type="text"
                      value={rule.comment ?? ""}
                      onChange={(e) =>
                        updateRule(rule.id, { comment: e.target.value })
                      }
                      className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                      placeholder="Informazioni utili per chi esegue e approva la regola"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={addRule}
          className="mt-1 rounded-xl border border-dashed border-slate-600 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-slate-900"
        >
          + Aggiungi regola di automatic adjustment
        </button>
      </div>

      {/* ==============================================================
       * MODAL: DATO DA RETTIFICARE (PoV dimensionale con TAB per dimensioni)
       * ============================================================== */}
      {povModalRuleId && povDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-950 p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Dato da rettificare – Point of view
                </h2>
                <p className="text-[11px] text-slate-400">
                  Definisci l&apos;incrocio dimensionale (Legal Entity, Piano dei
                  conti, Centro di costo, Divisione).
                </p>
              </div>
              <button
                type="button"
                onClick={closePovModal}
                className="rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-900"
              >
                ✕
              </button>
            </div>

            {/* TAB dimensioni */}
            <div className="mb-3 flex flex-wrap gap-1 border-b border-slate-800 pb-2 text-[11px]">
              {POV_DIMENSIONS.map((dim) => (
                <button
                  key={dim}
                  type="button"
                  onClick={() => setPovActiveDim(dim)}
                  className={
                    povActiveDim === dim
                      ? "rounded-md bg-slate-800 px-3 py-1 font-medium text-slate-100"
                      : "rounded-md px-3 py-1 text-slate-400 hover:bg-slate-900"
                  }
                >
                  {DIMENSION_LABELS[dim]}
                </button>
              ))}
            </div>

            {/* CONTENUTO TAB: una dimensione alla volta */}
            <div className="space-y-3">
              <PovDimensionEditor
                dim={povActiveDim}
                selection={getDimSelectionFromDraft(povActiveDim)}
                onChange={(sel) => updateDimSelectionInDraft(povActiveDim, sel)}
              />
            </div>

            <div className="mt-5 flex items-center justify-between text-[11px] text-slate-400">
              <span>
                Le impostazioni verranno applicate solo a questa regola di
                automatic adjustment.
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={closePovModal}
                  className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-200 hover:bg-slate-800"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={confirmPovModal}
                  className="rounded-md bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-500"
                >
                  Salva point of view
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
       * MODAL: TIPO TRATTAMENTO (destinazione + logica)
       * ============================================================== */}
      {treatmentModalRuleId && treatmentDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-950 p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Tipo trattamento
                </h2>
                <p className="text-[11px] text-slate-400">
                  Definisci account/entità di destinazione e logica di
                  calcolo dell&apos;adjustment.
                </p>
              </div>
              <button
                type="button"
                onClick={closeTreatmentModal}
                className="rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-900"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid gap-2 md:grid-cols-[1.5fr_1fr]">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Account destinazione
                  </label>
                  <input
                    type="text"
                    value={treatmentDraft.targetAccount}
                    onChange={(e) =>
                      setTreatmentDraft((prev) =>
                        prev ? { ...prev, targetAccount: e.target.value } : prev
                      )
                    }
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                    placeholder="es. 499000"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Entità destinazione
                  </label>
                  <input
                    type="text"
                    value={treatmentDraft.targetEntity ?? ""}
                    onChange={(e) =>
                      setTreatmentDraft((prev) =>
                        prev ? { ...prev, targetEntity: e.target.value } : prev
                      )
                    }
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                    placeholder="(opzionale)"
                  />
                </div>
              </div>

              <div className="grid gap-2 md:grid-cols-[1.5fr_1fr]">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Tipo adjustment
                  </label>
                  <select
                    value={treatmentDraft.mode}
                    onChange={(e) =>
                      handleModeChange(e.target.value as AdjustmentMode)
                    }
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                  >
                    <option value="PERCENTAGE">Percentuale</option>
                    <option value="ABSOLUTE">Valore assoluto</option>
                    <option value="EXPRESSION">Espressione</option>
                  </select>
                </div>

                {treatmentDraft.mode === "EXPRESSION" ? (
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Espressione
                    </label>
                    <input
                      type="text"
                      value={treatmentDraft.expression ?? ""}
                      onChange={(e) =>
                        setTreatmentDraft((prev) =>
                          prev ? { ...prev, expression: e.target.value } : prev
                        )
                      }
                      className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                      placeholder="es. amount * 0.05"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Valore
                    </label>
                    <input
                      type="number"
                      value={treatmentDraft.value ?? 0}
                      onChange={(e) =>
                        setTreatmentDraft((prev) =>
                          prev
                            ? { ...prev, value: Number(e.target.value || 0) }
                            : prev
                        )
                      }
                      className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                      placeholder={
                        treatmentDraft.mode === "PERCENTAGE"
                          ? "es. 5 (=5%)"
                          : "es. 1000"
                      }
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between text-[11px] text-slate-400">
              <span>Impostazioni applicate solo a questa regola.</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={closeTreatmentModal}
                  className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-200 hover:bg-slate-800"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={confirmTreatmentModal}
                  className="rounded-md bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-500"
                >
                  Salva trattamento
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------
 * Badge Regola + Tooltip PoV
 * ---------------------------------------------------------------- */

type RulePovBadgeProps = {
  rule: AutomaticAdjustmentRule;
  index: number;
  expanded: boolean;
  onClick: () => void;
};

function RulePovBadge({ rule, index, expanded, onClick }: RulePovBadgeProps) {
  const summaries = getPovSummaryData(rule);

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300 hover:bg-slate-700"
      >
        <span>{expanded ? "▼" : "►"}</span>
        <span>Regola {index + 1}</span>
      </button>

      {/* Tooltip PoV (stesse info dei riquadri) */}
      <div className="pointer-events-none absolute left-0 z-50 mt-1 hidden w-80 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-[11px] text-slate-100 shadow-xl group-hover:block">
        {summaries.length === 0 ? (
          <p className="text-[11px] text-slate-400">
            Point of view non definito.
          </p>
        ) : (
          summaries.map((s, i) => (
            <div key={s.dim} className={i === 0 ? "" : "mt-2"}>
              <div className="font-semibold text-slate-100">{s.title}</div>
              {s.lines.map((line, idx) => (
                <div key={idx} className="text-[11px] text-slate-300">
                  {line}
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
 * Riquadri riassuntivi del PoV (4 box in una riga)
 * ---------------------------------------------------------------- */

type PovSummaryGridProps = {
  rule: AutomaticAdjustmentRule;
};

function PovSummaryGrid({ rule }: PovSummaryGridProps) {
  const summaries = getPovSummaryData(rule);

  return (
    <div className="grid gap-2 grid-cols-1 md:grid-cols-4 text-[11px]">
      {summaries.map((s) => (
        <div
          key={s.dim}
          className="rounded-md border border-slate-800 bg-slate-900/80 p-2 h-28 flex flex-col"
        >
          <div className="font-semibold text-slate-100 text-xs mb-1">
            {s.title}
          </div>
          <div className="flex-1 overflow-y-auto space-y-0.5">
            {s.lines.map((line, idx) => (
              <div key={idx} className="text-[11px] text-slate-300">
                {line}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}


/* ------------------------------------------------------------------
 * Editor per UNA dimensione nel PoV (usato nel dialog "Dato da rettificare")
 * ---------------------------------------------------------------- */

type PovDimEditorProps = {
  dim: PovDimensionKey;
  selection: PovDimensionSelection;
  onChange: (sel: PovDimensionSelection) => void;
};

function PovDimensionEditor({ dim, selection, onChange }: PovDimEditorProps) {
  const [search, setSearch] = React.useState("");

  const hierarchies = MOCK_HIERARCHIES[dim];

  // ---- dati per gerarchia ----
  const treeRoots =
    selection.hierarchyId && MOCK_HIERARCHY_TREES[selection.hierarchyId]
      ? MOCK_HIERARCHY_TREES[selection.hierarchyId]
      : [];

  // flatten tree → mappa id → nodo (per mostrare i selezionati)
  const nodeIndex = React.useMemo(() => {
    const idx = new Map<string, HierNode>();
    const visit = (nodes: HierNode[]) => {
      for (const n of nodes) {
        idx.set(n.id, n);
        if (n.children) visit(n.children);
      }
    };
    visit(treeRoots);
    return idx;
  }, [treeRoots]);

  // ---- dati per elenco LIST ----
  const elements = MOCK_ELEMENTS[dim];
  const selectedElementIds = selection.elements ?? [];

  const availableElements = elements.filter(
    (el) => !selectedElementIds.includes(el.id)
  );
  const filteredAvailable = availableElements.filter((el) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      el.id.toLowerCase().includes(q) || el.name.toLowerCase().includes(q)
    );
  });
  const selectedElements = elements.filter((el) =>
    selectedElementIds.includes(el.id)
  );

  const toggleElement = (id: string) => {
    const current = selection.elements ?? [];
    const isSelected = current.includes(id);
    const next = isSelected
      ? current.filter((x) => x !== id)
      : [...current, id];

    onChange({
      mode: "LIST",
      elements: next,
    });
  };

  // ---- toggle nodo gerarchia ----
  const selectedNodeIds = selection.nodeIds ?? [];

  const toggleNode = (id: string) => {
    const isSelected = selectedNodeIds.includes(id);
    const next = isSelected
      ? selectedNodeIds.filter((x) => x !== id)
      : [...selectedNodeIds, id];

    onChange({
      mode: "HIERARCHY",
      hierarchyId: selection.hierarchyId,
      nodeIds: next,
    });
  };

  const selectedNodes =
    selection.nodeIds?.map((id) => nodeIndex.get(id)).filter(Boolean) ?? [];

  return (
    <div className="space-y-3">
      {/* Header dimensione + modalità */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-slate-100">
            {DIMENSION_LABELS[dim]}
          </p>
          <p className="text-[11px] text-slate-400">
            Scegli il perimetro della dimensione per questa regola.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400">
            Modalità selezione:
          </span>
          <select
            value={selection.mode}
            onChange={(e) =>
              onChange({
                mode: e.target.value as PovSelectionMode,
              })
            }
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100"
          >
            <option value="ALL">{MODE_LABELS.ALL}</option>
            <option value="HIERARCHY">{MODE_LABELS.HIERARCHY}</option>
            <option value="LIST">{MODE_LABELS.LIST}</option>
          </select>
        </div>
      </div>

      {/* ---- Modalità TUTTI ---- */}
      {selection.mode === "ALL" && (
        <p className="text-[11px] text-slate-400">
          Verranno considerati tutti gli elementi della dimensione.
        </p>
      )}

      {/* ---- Modalità GERARCHIA (multi-nodo) ---- */}
      {selection.mode === "HIERARCHY" && (
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Gerarchia
              </label>
              <select
                value={selection.hierarchyId ?? ""}
                onChange={(e) =>
                  onChange({
                    mode: "HIERARCHY",
                    hierarchyId: e.target.value || undefined,
                    nodeIds: [],
                  })
                }
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
              >
                <option value="">Seleziona gerarchia…</option>
                {hierarchies.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end justify-end text-[11px] text-slate-500">
              {selection.hierarchyId ? (
                <span>
                  Nodi selezionati:{" "}
                  <span className="text-slate-200">
                    {selectedNodeIds.length}
                  </span>
                </span>
              ) : null}
            </div>
          </div>

          {selection.hierarchyId && (
            <div className="grid gap-3 md:grid-cols-2">
              {/* Albero a sinistra */}
              <div className="space-y-2">
                <p className="text-[11px] text-slate-400">
                  Seleziona i nodi della gerarchia da includere.
                </p>
                <div className="max-h-48 overflow-y-auto rounded-md border border-slate-800 bg-slate-900/80 p-2 text-[11px]">
                  {treeRoots.length === 0 ? (
                    <p className="text-slate-500">
                      Nessun nodo definito per questa gerarchia.
                    </p>
                  ) : (
                    treeRoots.map((node) => (
                      <HierarchyTreeNode
                        key={node.id}
                        node={node}
                        level={0}
                        selectedIds={selectedNodeIds}
                        onToggle={toggleNode}
                      />
                    ))
                  )}
                </div>
              </div>

              {/* Nodi selezionati a destra */}
              <div className="space-y-2">
                <p className="text-[11px] text-slate-400">
                  Nodi selezionati
                </p>
                {selectedNodes.length === 0 ? (
                  <p className="rounded-md border border-dashed border-slate-700 bg-slate-900/70 px-2 py-1.5 text-[11px] text-slate-500">
                    Nessun nodo selezionato.
                  </p>
                ) : (
                  <div className="max-h-48 overflow-y-auto rounded-md border border-slate-800 bg-slate-900/80">
                    <table className="w-full border-separate border-spacing-y-0 text-[11px]">
                      <thead className="sticky top-0 bg-slate-950/95">
                        <tr className="text-slate-400">
                          <th className="px-2 py-1 text-left font-normal w-6"></th>
                          <th className="px-2 py-1 text-left font-normal">
                            Nodo
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedNodes.map((n) => (
                          <tr
                            key={n!.id}
                            className="border-t border-slate-900/60 hover:bg-slate-800/70"
                          >
                            <td className="px-2 py-1 align-middle">
                              <button
                                type="button"
                                onClick={() => toggleNode(n!.id)}
                                className="rounded-full border border-slate-700 px-1 text-[10px] text-slate-300 hover:bg-slate-800"
                              >
                                ✕
                              </button>
                            </td>
                            <td className="px-2 py-1 align-middle text-slate-200">
                              {n!.name}{" "}
                              <span className="font-mono text-slate-500">
                                ({n!.id})
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---- Modalità ELENCO (affiancata) ---- */}
      {selection.mode === "LIST" && (
        <div className="space-y-2">
          <p className="text-[11px] text-slate-400">
            Definisci l&apos;elenco degli elementi da includere nel point of view.
          </p>

          <div className="grid gap-3 md:grid-cols-2">
            {/* Colonna sinistra: ricerca + disponibili */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  Seleziona elementi disponibili
                </span>
                <span className="text-[11px] text-slate-500">
                  Disponibili:{" "}
                  <span className="text-slate-200">
                    {availableElements.length}
                  </span>
                </span>
              </div>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cerca per codice o nome…"
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-100 placeholder:text-slate-500"
              />

              <div className="max-h-40 overflow-y-auto rounded-md border border-slate-800 bg-slate-900/80">
                <table className="w-full border-separate border-spacing-y-0 text-[11px]">
                  <thead className="sticky top-0 bg-slate-950/95">
                    <tr className="text-slate-400">
                      <th className="px-2 py-1 text-left font-normal w-6"></th>
                      <th className="px-2 py-1 text-left font-normal">
                        Codice
                      </th>
                      <th className="px-2 py-1 text-left font-normal">
                        Descrizione
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAvailable.length === 0 && (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-2 py-2 text-[11px] text-slate-500"
                        >
                          Nessun elemento trovato con il filtro corrente.
                        </td>
                      </tr>
                    )}
                    {filteredAvailable.map((el) => (
                      <tr
                        key={el.id}
                        className="cursor-pointer border-t border-slate-900/60 hover:bg-slate-800/70"
                        onClick={() => toggleElement(el.id)}
                      >
                        <td className="px-2 py-1 align-middle">
                          <input
                            type="checkbox"
                            checked={false}
                            onChange={() => toggleElement(el.id)}
                            className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900"
                          />
                        </td>
                        <td className="px-2 py-1 align-middle font-mono text-slate-200">
                          {el.id}
                        </td>
                        <td className="px-2 py-1 align-middle text-slate-400">
                          {el.name}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Colonna destra: selezionati */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  Elementi selezionati
                </span>
                <span className="text-[11px] text-slate-500">
                  {selectedElementIds.length === 0 ? (
                    "Nessun elemento selezionato."
                  ) : (
                    <>
                      Totale:{" "}
                      <span className="text-slate-200">
                        {selectedElementIds.length}
                      </span>
                    </>
                  )}
                </span>
              </div>

              {selectedElementIds.length > 0 && (
                <div className="max-h-40 overflow-y-auto rounded-md border border-slate-800 bg-slate-900/80">
                  <table className="w-full border-separate border-spacing-y-0 text-[11px]">
                    <thead className="sticky top-0 bg-slate-950/95">
                      <tr className="text-slate-400">
                        <th className="px-2 py-1 text-left font-normal w-6"></th>
                        <th className="px-2 py-1 text-left font-normal">
                          Codice
                        </th>
                        <th className="px-2 py-1 text-left font-normal">
                          Descrizione
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedElements.map((el) => (
                        <tr
                          key={el.id}
                          className="border-t border-slate-900/60 hover:bg-slate-800/70"
                        >
                          <td className="px-2 py-1 align-middle">
                            <button
                              type="button"
                              onClick={() => toggleElement(el.id)}
                              className="rounded-full border border-slate-700 px-1 text-[10px] text-slate-300 hover:bg-slate-800"
                            >
                              ✕
                            </button>
                          </td>
                          <td className="px-2 py-1 align-middle font-mono text-slate-200">
                            {el.id}
                          </td>
                          <td className="px-2 py-1 align-middle text-slate-400">
                            {el.name}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------
 * Nodo ricorsivo per l'albero della gerarchia
 * ---------------------------------------------------------------- */

type HierarchyTreeNodeProps = {
  node: HierNode;
  level: number;
  selectedIds: string[];
  onToggle: (id: string) => void;
};

function HierarchyTreeNode({
  node,
  level,
  selectedIds,
  onToggle,
}: HierarchyTreeNodeProps) {
  const [open, setOpen] = React.useState(true);
  const isSelected = selectedIds.includes(node.id);
  const hasChildren = !!node.children && node.children.length > 0;

  return (
    <div className="mb-1">
      <div
        className="flex items-center gap-1"
        style={{ paddingLeft: level * 12 }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="text-[10px] text-slate-400 hover:text-slate-200"
          >
            {open ? "▼" : "►"}
          </button>
        ) : (
          <span className="inline-block w-3" />
        )}

        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggle(node.id)}
          className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 mr-1"
        />

        <span
          className="cursor-pointer text-[11px] text-slate-200 hover:text-slate-50"
          onClick={() => onToggle(node.id)}
        >
          {node.name}{" "}
          <span className="font-mono text-slate-500">({node.id})</span>
        </span>
      </div>

      {hasChildren && open && (
        <div className="mt-0.5">
          {node.children!.map((child) => (
            <HierarchyTreeNode
              key={child.id}
              node={child}
              level={level + 1}
              selectedIds={selectedIds}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}
