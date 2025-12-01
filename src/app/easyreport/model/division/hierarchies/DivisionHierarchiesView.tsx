"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AccountHierarchy as DivisionHierarchy,
  AccountHierarchyNode,
} from "../../account/hierarchies/types";
import HierarchySidebar from "../../account/hierarchies/HierarchySidebar";
import HierarchyTree from "../../account/hierarchies/HierarchyTree";
import DivisionHierarchyCatalog from "./DivisionHierarchyCatalog";

import {
  fetchDivisionHierarchies,
  fetchAllDivisionHierarchyNodes,
  createDivisionHierarchy,
  replaceDivisionHierarchyNodes,
  deleteDivisionHierarchy,
} from "../../../../../lib/division-hierarchies-repository";

type HierarchyStats = {
  nodeCount: number;
  unboundCount: number;
};

type DivisionLite = {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
};

type Props = {
  divisions: DivisionLite[];
};

export default function DivisionHierarchiesView({ divisions }: Props) {
  const [hierarchies, setHierarchies] = useState<DivisionHierarchy[]>([]);
  const [allNodes, setAllNodes] = useState<AccountHierarchyNode[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [hs, nodes] = await Promise.all([
          fetchDivisionHierarchies(),
          fetchAllDivisionHierarchyNodes(),
        ]);
        setHierarchies(hs);
        setAllNodes(nodes);

        if (!selectedId && hs.length > 0) {
          const def = hs.find((h) => h.isDefault);
          setSelectedId((def ?? hs[0]).id);
        }
      } catch (err: unknown) {
        // log dettagliato, non solo {}
        try {
          console.error("Errore caricamento gerarchie Divisioni RAW:", {
            value: err,
            type: typeof err,
            json:
              typeof err === "object" && err !== null
                ? JSON.stringify(err, null, 2)
                : String(err),
          });
        } catch {
          console.error(
            "Errore caricamento gerarchie Divisioni RAW (stringify fallita):",
            err
          );
        }

        let realError: Error;
        if (err instanceof Error) {
          realError = err;
        } else if (typeof err === "string") {
          realError = new Error(err);
        } else {
          realError = new Error(
            "Errore generico nel caricamento delle gerarchie Divisioni."
          );
        }

        setError(realError);
      } finally {
        setLoading(false);
      }
    };

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const effectiveId = selectedId ?? (hierarchies[0]?.id ?? "");

  const nodesForHierarchy = allNodes.filter(
    (n) => n.hierarchyId === effectiveId
  );

  const selectedHierarchy = hierarchies.find((h) => h.id === effectiveId);

  const statsById: Record<string, HierarchyStats> = useMemo(() => {
    const stats: Record<string, HierarchyStats> = {};
    for (const h of hierarchies) {
      const nodes = allNodes.filter((n) => n.hierarchyId === h.id);
      const usedCodes = new Set(
        nodes
          .filter((n) => n.type === "ACCOUNT" && n.accountCode)
          .map((n) => n.accountCode as string)
      );

      const unbound = divisions.filter(
        (d) => d.is_active && !usedCodes.has(d.code)
      ).length;

      stats[h.id] = {
        nodeCount: nodes.length,
        unboundCount: unbound,
      };
    }
    return stats;
  }, [allNodes, hierarchies, divisions]);

  const usedCodesForSelected = useMemo(
    () =>
      Array.from(
        new Set(
          nodesForHierarchy
            .filter((n) => n.type === "ACCOUNT" && n.accountCode)
            .map((n) => n.accountCode as string)
        )
      ),
    [nodesForHierarchy]
  );

  const handleChangeNodes = (updated: AccountHierarchyNode[]) => {
    setAllNodes((prev) => {
      const others = prev.filter((n) => n.hierarchyId !== effectiveId);
      return [...others, ...updated];
    });
  };

  const handleAddFromDivision = (
    parentNodeId: string | null,
    divisionCode: string
  ) => {
    const d = divisions.find((c) => c.code === divisionCode);
    const code = d?.code ?? divisionCode;
    const name = d?.name ?? "Divisione";

    const alreadyUsed = nodesForHierarchy.some(
      (n) => n.type === "ACCOUNT" && n.accountCode === code
    );
    if (alreadyUsed) {
      alert(`La divisione ${code} è già presente nella gerarchia selezionata.`);
      return;
    }

    setAllNodes((prev) => {
      const current = prev.filter((n) => n.hierarchyId === effectiveId);
      const others = prev.filter((n) => n.hierarchyId !== effectiveId);

      const siblings = current.filter(
        (n) => (n.parentNodeId ?? null) === (parentNodeId ?? null)
      );
      const maxOrder = siblings.reduce((m, n) => Math.max(m, n.order), 0);

      const newNode: AccountHierarchyNode = {
        nodeId: `DIVNODE-${effectiveId}-${Date.now()}-${Math.random()
          .toString(16)
          .slice(2, 8)}`,
        hierarchyId: effectiveId,
        parentNodeId,
        order: maxOrder + 1,
        type: "ACCOUNT",
        code,
        name,
        accountCode: code,
      };

      return [...others, ...current, newNode];
    });
  };

  const handleAddStructuralNode = (code: string, name: string) => {
    setAllNodes((prev) => {
      const current = prev.filter((n) => n.hierarchyId === effectiveId);
      const others = prev.filter((n) => n.hierarchyId !== effectiveId);

      const siblingsRoot = current.filter((n) => n.parentNodeId === null);
      const maxOrder = siblingsRoot.reduce((m, n) => Math.max(m, n.order), 0);

      const newNode: AccountHierarchyNode = {
        nodeId: `STRUCT-${effectiveId}-${Date.now()}-${Math.random()
          .toString(16)
          .slice(2, 8)}`,
        hierarchyId: effectiveId,
        parentNodeId: null,
        order: maxOrder + 1,
        type: "NODE",
        code,
        name,
        accountCode: undefined,
      };

      return [...others, ...current, newNode];
    });
  };

  const handleEditStructuralNode = (
    nodeId: string,
    code: string,
    name: string
  ) => {
    setAllNodes((prev) =>
      prev.map((n) =>
        n.nodeId === nodeId && n.type === "NODE" ? { ...n, code, name } : n
      )
    );
  };

  const handleDeleteNode = (nodeId: string) => {
    setAllNodes((prev) => prev.filter((n) => n.nodeId !== nodeId));
  };

  const handleSave = async () => {
    if (!effectiveId) return;
    setSaving(true);
    try {
      await replaceDivisionHierarchyNodes(effectiveId, nodesForHierarchy);
      alert("Gerarchia Divisioni salvata.");
    } catch (err: any) {
      console.error("Errore salvataggio gerarchia Divisioni:", err);
      alert("Errore durante il salvataggio. Vedi console.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateHierarchy = async () => {
    const name = window.prompt("Nome nuova gerarchia divisioni:");
    if (!name || name.trim() === "") return;

    try {
      setSaving(true);
      const desc = window.prompt(
        "Descrizione (opzionale) per la nuova gerarchia:",
        ""
      );
      const h = await createDivisionHierarchy(
        name.trim(),
        desc && desc.trim() !== "" ? desc.trim() : null,
        hierarchies.length === 0
      );
      setHierarchies((prev) => [...prev, h]);
      setSelectedId(h.id);
    } catch (err: any) {
      console.error("Errore creazione gerarchia Divisioni:", err);
      alert("Errore durante la creazione. Vedi console.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHierarchy = async () => {
    if (!effectiveId) return;
    const h = hierarchies.find((x) => x.id === effectiveId);
    if (!h) return;

    const ok = window.confirm(
      `Vuoi eliminare la gerarchia "${h.name}" e tutti i nodi associati?`
    );
    if (!ok) return;

    try {
      setSaving(true);
      await deleteDivisionHierarchy(effectiveId);
      setHierarchies((prev) => prev.filter((x) => x.id !== effectiveId));
      setAllNodes((prev) => prev.filter((n) => n.hierarchyId !== effectiveId));
      const remaining = hierarchies.filter((x) => x.id !== effectiveId);
      setSelectedId(remaining[0]?.id ?? null);
    } catch (err: any) {
      console.error("Errore delete gerarchia Divisioni:", err);
      alert("Errore durante l'eliminazione. Vedi console.");
    } finally {
      setSaving(false);
    }
  };

  if (loading && hierarchies.length === 0) {
    return (
      <div className="text-xs text-slate-400">
        Caricamento gerarchie divisioni...
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-xs text-rose-400">
        <div>Errore nel caricamento delle gerarchie divisioni.</div>
        <div>
          <span className="font-semibold">Dettaglio:</span>{" "}
          <span className="font-mono break-all">
            {error.message || "Nessun messaggio disponibile"}
          </span>
        </div>
        <div>Controlla la console del browser per maggiori dettagli.</div>
      </div>
    );
  }

  if (hierarchies.length === 0) {
    return (
      <div className="flex flex-col gap-3 text-xs text-slate-400">
        <div>
          Nessuna gerarchia definita per le divisioni (dimension_type ={" "}
          <code>DIVISION</code>).
        </div>
        <button
          type="button"
          onClick={handleCreateHierarchy}
          className="w-fit rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-500"
        >
          Crea la prima gerarchia
        </button>
      </div>
    );
  }

  return (
    <div className="flex w-full gap-4">
      <div className="w-64 shrink-0">
        <HierarchySidebar
          hierarchies={hierarchies}
          selectedId={effectiveId}
          onSelect={setSelectedId}
          stats={Object.fromEntries(
            Object.entries(statsById).map(([id, s]) => [
              id,
              {
                nodeCount: s.nodeCount,
                unboundAccountCount: s.unboundCount,
              },
            ])
          )}
          onCreate={handleCreateHierarchy}
        />
      </div>

      <div className="flex flex-1 flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              {selectedHierarchy?.name ?? "Gerarchia divisioni"}
            </h2>
            {selectedHierarchy?.description && (
              <p className="mt-1 text-[11px] text-slate-400">
                {selectedHierarchy.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDeleteHierarchy}
              disabled={saving || !effectiveId}
              className="rounded-xl border border-rose-600/60 px-3 py-1.5 text-[11px] font-medium text-rose-300 hover:bg-rose-600/10 disabled:opacity-50"
            >
              Elimina
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !effectiveId}
              className="rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {saving ? "Salvataggio..." : "Salva gerarchia"}
            </button>
          </div>
        </div>

        <div className="flex flex-1 gap-4">
          <div className="w-72 shrink-0">
            <DivisionHierarchyCatalog
              usedCodes={usedCodesForSelected}
              divisions={divisions}
            />
          </div>
          <div className="flex-1">
            <HierarchyTree
              nodes={nodesForHierarchy}
              onChange={handleChangeNodes}
              onAddNode={handleAddStructuralNode}
              onEditNode={handleEditStructuralNode}
              onDeleteNode={handleDeleteNode}
              onAddNodeFromAccount={(
                parent,
                codeFromDnD // qui è il codice divisione
              ) => handleAddFromDivision(parent, codeFromDnD)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
