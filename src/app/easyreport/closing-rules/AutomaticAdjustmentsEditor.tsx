// src/app/easyreport/closing-rules/AutomaticAdjustmentsEditor.tsx
"use client";

import React from "react";
import {
  AutomaticAdjustmentRule,
  TreatmentType,
  PovDimensionKey,
  PovSelection,
  PovSelectionMode,
  PovDimensionSelection,
} from "./types";
import {
  createEmptyAutomaticRule,
  fetchDimensionHierarchies,
  fetchDimensionHierarchyNodes,
  DimensionHierarchyDto,
  DimensionHierarchyNodeDto,
} from "./api";

import { useAccounts } from "@/hooks/useAccounts";
import { useLegalEntities } from "@/hooks/useLegalEntities";
import { useCostCenters } from "@/hooks/useCostCenters";
import { useDivisions } from "@/hooks/useDivisions";

// ------------------------------------------------------------------
// Metadati PoV e dimensioni
// ------------------------------------------------------------------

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

type DimensionTypeFilter =
  | "ACCOUNT"
  | "LEGAL_ENTITY"
  | "COST_CENTER"
  | "DIVISION";

const DIMENSION_TO_TYPE: Record<PovDimensionKey, DimensionTypeFilter> = {
  LEGAL_ENTITY: "LEGAL_ENTITY",
  ACCOUNT: "ACCOUNT",
  COST_CENTER: "COST_CENTER",
  DIVISION: "DIVISION",
};

type HierarchyInfo = {
  id: string;
  name: string;
  description?: string | null;
  dimension_type?: DimensionTypeFilter;
  is_default?: boolean;
};

type HierNode = {
  id: string;
  name: string;
  code?: string;
  children?: HierNode[];
};

type ElementInfo = {
  code: string;
  name: string;
};

type PovDimSummary = {
  dim: PovDimensionKey;
  title: string;
  lines: string[];
};

type PovLookupContext = {
  elementsByDim: Partial<Record<PovDimensionKey, ElementInfo[]>>;
  hierarchiesByDim: Partial<Record<PovDimensionKey, HierarchyInfo[]>>;
  hierarchyTrees: Record<string, HierNode[]>;
};

// ------------------------------------------------------------------
// Helpers per albero gerarchia + summary PoV
// ------------------------------------------------------------------

function buildHierarchyTree(nodes: DimensionHierarchyNodeDto[]): HierNode[] {
  const byId = new Map<string, HierNode>();
  const childrenByParent = new Map<string | null, HierNode[]>();

  for (const n of nodes) {
    const node: HierNode = {
      id: n.node_id,
      name: n.name,
      code: n.code,
      children: [],
    };
    byId.set(n.node_id, node);

    const parentKey = n.parent_node_id ?? null;
    const arr = childrenByParent.get(parentKey) ?? [];
    arr.push(node);
    childrenByParent.set(parentKey, arr);
  }

  // collega figli ai genitori
  for (const [parentId, children] of childrenByParent.entries()) {
    if (parentId === null) continue;
    const parent = byId.get(parentId);
    if (!parent) continue;
    parent.children = children;
  }

  // root = parent_node_id null
  return childrenByParent.get(null) ?? [];
}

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

function getPovSummaryData(
  rule: AutomaticAdjustmentRule,
  ctx: PovLookupContext
): PovDimSummary[] {
  const pov = rule.pov as PovSelection | undefined;

  const result: PovDimSummary[] = [];

  for (const dim of POV_DIMENSIONS) {
    const title = DIMENSION_LABELS[dim];
    const sel = pov?.[dim] as PovDimensionSelection | undefined;

    if (!sel) {
      result.push({
        dim,
        title,
        lines: ["(non impostato)"],
      });
      continue;
    }

    if (sel.mode === "ALL" || !sel.mode) {
      result.push({
        dim,
        title,
        lines: ["Tutti gli elementi"],
      });
      continue;
    }

    if (sel.mode === "LIST") {
      const elements = sel.elements ?? [];
      if (elements.length === 0) {
        result.push({
          dim,
          title,
          lines: ["Elenco vuoto (nessun elemento selezionato)"],
        });
      } else {
        const dimElements = ctx.elementsByDim[dim] ?? [];
        const dict = new Map(dimElements.map((e) => [e.code, e.name] as const));
        const lines = elements.map((code) => {
          const name = dict.get(code) ?? "(descrizione non trovata)";
          return `${code} — ${name}`;
        });
        result.push({
          dim,
          title,
          lines: ["Modalità: elenco", "Elementi selezionati:", ...lines],
        });
      }
      continue;
    }

    if (sel.mode === "HIERARCHY") {
      const hierId = sel.hierarchyId;
      const nodeIds = sel.nodeIds ?? [];
      if (!hierId) {
        result.push({
          dim,
          title,
          lines: ["Modalità: gerarchia", "Gerarchia non selezionata"],
        });
        continue;
      }

      const dimHierarchies = ctx.hierarchiesByDim[dim] ?? [];
      const hierName =
        dimHierarchies.find((h) => h.id === hierId)?.name ?? hierId;
      const roots = ctx.hierarchyTrees[hierId] ?? [];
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

  return result;
}

// Sintesi compatta per mostrare accanto al bottone "Tipo trattamento"
function getTreatmentQuickLabel(rule: AutomaticAdjustmentRule): string {
  const parts: string[] = [];

  if (rule.targetAccount) {
    parts.push(`Account: ${rule.targetAccount}`);
  } else {
    parts.push("Account non impostato");
  }

  if (rule.treatmentType === "IMPOSE_FROM_SUBSYSTEM") {
    parts.push("Imponi da sottosistema");
    if (rule.subsystemCode) {
      parts.push(`Sottosistema: ${rule.subsystemCode}`);
    } else {
      parts.push("Sottosistema non impostato");
    }
  } else if (rule.treatmentType === "IMPOSE_BUDGET") {
    parts.push("Imponi budget");
  } else {
    parts.push("Tipo trattamento non impostato");
  }

  return parts.join(" • ");
}

// ------------------------------------------------------------------
// Editor principale
// ------------------------------------------------------------------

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
    targetAccount: string;
    treatmentType: TreatmentType;
    subsystemCode?: string | null;
  } | null>(null);

  // Dati dimensioni reali (LIST) dai hook condivisi
  const {
    accounts = [],
  }: { accounts?: any[] } = useAccounts() as any;
  const {
    legalEntities = [],
  }: { legalEntities?: any[] } = useLegalEntities() as any;
  const {
    costCenters = [],
  }: { costCenters?: any[] } = useCostCenters() as any;
  const {
    divisions = [],
  }: { divisions?: any[] } = useDivisions() as any;

  const elementsByDim: PovLookupContext["elementsByDim"] =
    React.useMemo(() => {
      return {
        ACCOUNT: accounts.map((a) => ({
          code: a.code,
          name: a.name,
        })) as ElementInfo[],
        LEGAL_ENTITY: legalEntities.map((le) => ({
          code: le.code,
          name: le.name,
        })) as ElementInfo[],
        COST_CENTER: costCenters.map((cc) => ({
          code: cc.code,
          name: cc.name,
        })) as ElementInfo[],
        DIVISION: divisions.map((d) => ({
          code: d.code,
          name: d.name,
        })) as ElementInfo[],
      };
    }, [accounts, legalEntities, costCenters, divisions]);

  // Gerarchie e nodi reali (HIERARCHY)
  const [hierarchiesByDim, setHierarchiesByDim] = React.useState<
    Partial<Record<PovDimensionKey, HierarchyInfo[]>>
  >({});
  const [hierarchiesLoadingByDim, setHierarchiesLoadingByDim] =
    React.useState<Partial<Record<PovDimensionKey, boolean>>>({});
  const [hierarchiesErrorByDim, setHierarchiesErrorByDim] = React.useState<
    Partial<Record<PovDimensionKey, string>>
  >({});

  const [hierarchyTrees, setHierarchyTrees] = React.useState<
    Record<string, HierNode[]>
  >({});
  const [hierarchyNodesLoading, setHierarchyNodesLoading] = React.useState<
    Record<string, boolean>
  >({});
  const [hierarchyNodesError, setHierarchyNodesError] = React.useState<
    Record<string, string | null>
  >({});

  const ensureHierarchiesLoaded = React.useCallback(
    async (dim: PovDimensionKey) => {
      if (hierarchiesByDim[dim] || hierarchiesLoadingByDim[dim]) return;

      const dimensionType = DIMENSION_TO_TYPE[dim];

      setHierarchiesLoadingByDim((prev) => ({ ...prev, [dim]: true }));
      setHierarchiesErrorByDim((prev) => ({ ...prev, [dim]: undefined }));

      try {
        const data: DimensionHierarchyDto[] = await fetchDimensionHierarchies(
          dimensionType
        );
        const mapped: HierarchyInfo[] = data.map((h) => ({
          id: h.id,
          name: h.name,
          description: h.description,
          dimension_type: h.dimension_type as DimensionTypeFilter,
          is_default: h.is_default,
        }));
        setHierarchiesByDim((prev) => ({ ...prev, [dim]: mapped }));
      } catch (e) {
        console.error("Errore caricamento gerarchie", dim, e);
        setHierarchiesErrorByDim((prev) => ({
          ...prev,
          [dim]:
            e instanceof Error
              ? e.message
              : "Errore durante il caricamento delle gerarchie",
        }));
      } finally {
        setHierarchiesLoadingByDim((prev) => ({ ...prev, [dim]: false }));
      }
    },
    [hierarchiesByDim, hierarchiesLoadingByDim]
  );

  const ensureHierarchyTreeLoaded = React.useCallback(
    async (hierarchyId: string) => {
      if (hierarchyTrees[hierarchyId] || hierarchyNodesLoading[hierarchyId])
        return;

      setHierarchyNodesLoading((prev) => ({ ...prev, [hierarchyId]: true }));
      setHierarchyNodesError((prev) => ({ ...prev, [hierarchyId]: null }));

      try {
        const rows: DimensionHierarchyNodeDto[] =
          await fetchDimensionHierarchyNodes(hierarchyId);
        const tree = buildHierarchyTree(rows);
        setHierarchyTrees((prev) => ({ ...prev, [hierarchyId]: tree }));
      } catch (e) {
        console.error("Errore caricamento nodi gerarchia", hierarchyId, e);
        setHierarchyNodesError((prev) => ({
          ...prev,
          [hierarchyId]:
            e instanceof Error
              ? e.message
              : "Errore durante il caricamento dei nodi della gerarchia",
        }));
      } finally {
        setHierarchyNodesLoading((prev) => ({
          ...prev,
          [hierarchyId]: false,
        }));
      }
    },
    [hierarchyTrees, hierarchyNodesLoading]
  );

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

  // Apertura / chiusura modali

  const openPovModal = (rule: AutomaticAdjustmentRule) => {
    setPovModalRuleId(rule.id);
    setPovDraft((rule.pov as PovSelection) ?? {});
    setPovActiveDim("LEGAL_ENTITY");
    // carico almeno le gerarchie per la prima dimensione
    void ensureHierarchiesLoaded("LEGAL_ENTITY");
  };

  const openTreatmentModal = (rule: AutomaticAdjustmentRule) => {
    setTreatmentModalRuleId(rule.id);
    setTreatmentDraft({
      targetAccount: rule.targetAccount,
      treatmentType: (rule as any).treatmentType ?? "IMPOSE_BUDGET",
      subsystemCode: (rule as any).subsystemCode ?? null,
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
      targetAccount: treatmentDraft.targetAccount,
      treatmentType: treatmentDraft.treatmentType,
      subsystemCode: treatmentDraft.subsystemCode ?? null,
    });
    closeTreatmentModal();
  };

  // Helpers PoV draft (per modal)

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

  const summaryCtx: PovLookupContext = React.useMemo(
    () => ({
      elementsByDim,
      hierarchiesByDim,
      hierarchyTrees,
    }),
    [elementsByDim, hierarchiesByDim, hierarchyTrees]
  );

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
                      summaryCtx={summaryCtx}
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
                  <div className="flex flex-wrap gap-3 items-center">
                    <button
                      type="button"
                      onClick={() => openPovModal(rule)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-800"
                    >
                      Dato da rettificare
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openTreatmentModal(rule)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-800"
                      >
                        Tipo trattamento
                      </button>
                      <span className="inline-flex items-center rounded-full border border-slate-800 bg-slate-900/80 px-2 py-1 text-[11px] text-slate-300">
                        {getTreatmentQuickLabel(rule)}
                      </span>
                    </div>
                  </div>

                  {/* 4 riquadri di sintesi del PoV */}
                  <PovSummaryGrid rule={rule} summaryCtx={summaryCtx} />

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
                  onClick={() => {
                    setPovActiveDim(dim);
                    void ensureHierarchiesLoaded(dim);
                  }}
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
              {(() => {
                const dim = povActiveDim;
                const selection = getDimSelectionFromDraft(dim);

                const dimHierarchies = hierarchiesByDim[dim] ?? [];
                const selectedHierarchyId = selection.hierarchyId;
                const treeRoots =
                  selectedHierarchyId && hierarchyTrees[selectedHierarchyId]
                    ? hierarchyTrees[selectedHierarchyId]
                    : [];

                const elements = (elementsByDim[dim] ?? []) as ElementInfo[];

                const hierarchyLoading = !!hierarchiesLoadingByDim[dim];
                const hierarchyError = hierarchiesErrorByDim[dim];

                const selectedHierarchyLoading =
                  selectedHierarchyId &&
                  !!hierarchyNodesLoading[selectedHierarchyId];
                const selectedHierarchyError =
                  selectedHierarchyId &&
                  hierarchyNodesError[selectedHierarchyId];

                return (
                  <PovDimensionEditor
                    dim={dim}
                    selection={selection}
                    onChange={(sel) => updateDimSelectionInDraft(dim, sel)}
                    hierarchies={dimHierarchies}
                    treeRoots={treeRoots}
                    elements={elements}
                    onRequestLoadHierarchies={() =>
                      ensureHierarchiesLoaded(dim)
                    }
                    onRequestLoadHierarchyNodes={(hierId) =>
                      ensureHierarchyTreeLoaded(hierId)
                    }
                    hierarchiesLoading={hierarchyLoading}
                    hierarchiesError={hierarchyError || ""}
                    nodesLoading={!!selectedHierarchyLoading}
                    nodesError={
                      (selectedHierarchyError as string | null | undefined) ||
                      ""
                    }
                  />
                );
              })()}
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
                  Definisci account di destinazione, tipo di trattamento e (se necessario)
                  il sottosistema da cui leggere i dati.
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
              {/* Account di destinazione */}
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Account destinazione
                </label>
                <select
                  value={treatmentDraft.targetAccount}
                  onChange={(e) =>
                    setTreatmentDraft((prev) =>
                      prev ? { ...prev, targetAccount: e.target.value } : prev
                    )
                  }
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                >
                  <option value="">Seleziona un conto...</option>
                  {accounts.map((acc: any) => (
                    <option key={acc.id ?? acc.code} value={acc.code}>
                      {acc.code} — {acc.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tipo trattamento + sottosistema */}
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Tipo trattamento
                  </label>
                  <select
                    value={treatmentDraft.treatmentType}
                    onChange={(e) =>
                      setTreatmentDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              treatmentType: e.target.value as TreatmentType,
                            }
                          : prev
                      )
                    }
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                  >
                    <option value="IMPOSE_BUDGET">Imponi Budget</option>
                    <option value="IMPOSE_FROM_SUBSYSTEM">
                      Imponi da sottosistema
                    </option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Sottosistema
                  </label>
                  <input
                    type="text"
                    value={treatmentDraft.subsystemCode ?? ""}
                    onChange={(e) =>
                      setTreatmentDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              subsystemCode: e.target.value || null,
                            }
                          : prev
                      )
                    }
                    disabled={
                      treatmentDraft.treatmentType !== "IMPOSE_FROM_SUBSYSTEM"
                    }
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900/60 disabled:text-slate-500"
                    placeholder="es. SUBLEDGER_AP"
                  />
                  {treatmentDraft.treatmentType !== "IMPOSE_FROM_SUBSYSTEM" && (
                    <p className="mt-1 text-[10px] text-slate-500">
                      Il sottosistema è rilevante solo per &quot;Imponi da sottosistema&quot;.
                    </p>
                  )}
                </div>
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

// ------------------------------------------------------------------
// Badge Regola + Tooltip PoV
// ------------------------------------------------------------------

type RulePovBadgeProps = {
  rule: AutomaticAdjustmentRule;
  index: number;
  expanded: boolean;
  onClick: () => void;
  summaryCtx: PovLookupContext;
};

function RulePovBadge({
  rule,
  index,
  expanded,
  onClick,
  summaryCtx,
}: RulePovBadgeProps) {
  const summaries = getPovSummaryData(rule, summaryCtx);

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

// ------------------------------------------------------------------
// Riquadri riassuntivi del PoV (4 box in una riga)
// ------------------------------------------------------------------

type PovSummaryGridProps = {
  rule: AutomaticAdjustmentRule;
  summaryCtx: PovLookupContext;
};

function PovSummaryGrid({ rule, summaryCtx }: PovSummaryGridProps) {
  const summaries = getPovSummaryData(rule, summaryCtx);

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

// ------------------------------------------------------------------
// Editor per UNA dimensione nel PoV (usato nel dialog "Dato da rettificare")
// ------------------------------------------------------------------

type PovDimEditorProps = {
  dim: PovDimensionKey;
  selection: PovDimensionSelection;
  onChange: (sel: PovDimensionSelection) => void;
  hierarchies: HierarchyInfo[];
  treeRoots: HierNode[];
  elements: ElementInfo[];
  onRequestLoadHierarchies: () => void;
  onRequestLoadHierarchyNodes: (hierarchyId: string) => void;
  hierarchiesLoading: boolean;
  hierarchiesError: string;
  nodesLoading: boolean;
  nodesError: string;
};

function PovDimensionEditor({
  dim,
  selection,
  onChange,
  hierarchies,
  treeRoots,
  elements,
  onRequestLoadHierarchies,
  onRequestLoadHierarchyNodes,
  hierarchiesLoading,
  hierarchiesError,
  nodesLoading,
  nodesError,
}: PovDimEditorProps) {
  const [search, setSearch] = React.useState("");

  // ---- dati per gerarchia ----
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
  const selectedElementCodes = selection.elements ?? [];

  const availableElements = elements.filter(
    (el) => !selectedElementCodes.includes(el.code)
  );

  const filteredAvailable = availableElements.filter((el) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      el.code.toLowerCase().includes(q) || el.name.toLowerCase().includes(q)
    );
  });

  const selectedElements = elements.filter((el) =>
    selectedElementCodes.includes(el.code)
  );

  const toggleElement = (code: string) => {
    const current = selection.elements ?? [];
    const isSelected = current.includes(code);
    const next = isSelected
      ? current.filter((x) => x !== code)
      : [...current, code];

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
            value={selection.mode ?? "ALL"}
            onChange={(e) => {
              const mode = e.target.value as PovSelectionMode;
              if (mode === "HIERARCHY") {
                onRequestLoadHierarchies();
              }
              onChange({
                mode,
              });
            }}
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
                onChange={(e) => {
                  const hierId = e.target.value || undefined;
                  onChange({
                    mode: "HIERARCHY",
                    hierarchyId: hierId,
                    nodeIds: [],
                  });
                  if (hierId) {
                    onRequestLoadHierarchyNodes(hierId);
                  }
                }}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
              >
                <option value="">Seleziona gerarchia…</option>
                {hierarchies.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
              {hierarchiesLoading && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Caricamento gerarchie...
                </p>
              )}
              {hierarchiesError && (
                <p className="mt-1 text-[11px] text-red-300">
                  {hierarchiesError}
                </p>
              )}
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
                <div className="max-h-52 overflow-y-auto rounded-md border border-slate-800 bg-slate-900/80 p-2 text-[11px]">
                  {nodesLoading && (
                    <p className="text-[11px] text-slate-500">
                      Caricamento nodi gerarchia...
                    </p>
                  )}
                  {nodesError && !nodesLoading && (
                    <p className="text-[11px] text-red-300">{nodesError}</p>
                  )}
                  {!nodesLoading && !nodesError && treeRoots.length === 0 && (
                    <p className="text-[11px] text-slate-500">
                      Nessun nodo trovato per la gerarchia selezionata.
                    </p>
                  )}
                  {!nodesLoading &&
                    !nodesError &&
                    treeRoots.length > 0 &&
                    treeRoots.map((node) => (
                      <HierarchyTreeNode
                        key={node.id}
                        node={node}
                        level={0}
                        selectedIds={selectedNodeIds}
                        onToggle={toggleNode}
                      />
                    ))}
                </div>
              </div>

              {/* Tabellina nodi selezionati */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">
                    Nodi selezionati
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {selectedNodes.length === 0
                      ? "Nessun nodo selezionato."
                      : `Totale: ${selectedNodes.length}`}
                  </span>
                </div>

                {selectedNodes.length > 0 && (
                  <div className="max-h-40 overflow-y-auto rounded-md border border-slate-800 bg-slate-900/80">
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
                        key={el.code}
                        className="cursor-pointer border-t border-slate-900/60 hover:bg-slate-800/70"
                        onClick={() => toggleElement(el.code)}
                      >
                        <td className="px-2 py-1 align-middle">
                          <input
                            type="checkbox"
                            checked={false}
                            onChange={() => toggleElement(el.code)}
                            className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900"
                          />
                        </td>
                        <td className="px-2 py-1 align-middle font-mono text-slate-200">
                          {el.code}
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
                  {selectedElementCodes.length === 0 ? (
                    "Nessun elemento selezionato."
                  ) : (
                    <>
                      Totale:{" "}
                      <span className="text-slate-200">
                        {selectedElementCodes.length}
                      </span>
                    </>
                  )}
                </span>
              </div>

              {selectedElementCodes.length > 0 && (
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
                          key={el.code}
                          className="border-t border-slate-900/60 hover:bg-slate-800/70"
                        >
                          <td className="px-2 py-1 align-middle">
                            <button
                              type="button"
                              onClick={() => toggleElement(el.code)}
                              className="rounded-full border border-slate-700 px-1 text-[10px] text-slate-300 hover:bg-slate-800"
                            >
                              ✕
                            </button>
                          </td>
                          <td className="px-2 py-1 align-middle font-mono text-slate-200">
                            {el.code}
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

// ------------------------------------------------------------------
// Nodo ricorsivo per l'albero della gerarchia
// ------------------------------------------------------------------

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
    <div className="space-y-0.5">
      <div className="flex items-center gap-1">
        <div
          style={{ width: level * 12 }}
          className="shrink-0 border-l border-transparent"
        />
        {hasChildren && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="mr-1 text-[10px] text-slate-400 hover:text-slate-200"
          >
            {open ? "▼" : "►"}
          </button>
        )}
        {!hasChildren && (
          <span className="mr-1 text-[10px] text-slate-600">•</span>
        )}
        <label className="flex items-center gap-1 text-[11px] text-slate-100">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggle(node.id)}
            className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900"
          />
          <span>
            {node.name}{" "}
            <span className="font-mono text-slate-500">({node.id})</span>
          </span>
        </label>
      </div>
      {hasChildren && open && (
        <div className="ml-4 space-y-0.5">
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
