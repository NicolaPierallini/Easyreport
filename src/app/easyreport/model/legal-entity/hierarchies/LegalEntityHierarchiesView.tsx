"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AccountHierarchy as LegalEntityHierarchy,
  AccountHierarchyNode,
} from "../../account/hierarchies/types";
import HierarchySidebar from "../../account/hierarchies/HierarchySidebar";
import HierarchyTree from "../../account/hierarchies/HierarchyTree";
import LegalEntityHierarchyCatalog from "./LegalEntityHierarchyCatalog";

import {
  fetchLegalEntityHierarchies,
  fetchAllLegalEntityHierarchyNodes,
  createLegalEntityHierarchy,
  replaceLegalEntityHierarchyNodes,
  deleteLegalEntityHierarchy,
} from "../../../../../lib/legal-entity-hierarchies-repository";

type HierarchyStats = {
  nodeCount: number;
  unboundCount: number;
};

type LegalEntityLite = {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
};

type Props = {
  legalEntities: LegalEntityLite[];
};

export default function LegalEntityHierarchiesView({
  legalEntities,
}: Props) {
  const [hierarchies, setHierarchies] = useState<LegalEntityHierarchy[]>([]);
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
          fetchLegalEntityHierarchies(),
          fetchAllLegalEntityHierarchyNodes(),
        ]);
        setHierarchies(hs);
        setAllNodes(nodes);

        if (!selectedId && hs.length > 0) {
          const def = hs.find((h) => h.isDefault);
          setSelectedId((def ?? hs[0]).id);
        }
      } catch (err: any) {
        console.error("Errore caricamento gerarchie Legal Entity:", err);
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    load();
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

      const unbound = legalEntities.filter(
        (le) => le.is_active && !usedCodes.has(le.code)
      ).length;

      stats[h.id] = {
        nodeCount: nodes.length,
        unboundCount: unbound,
      };
    }
    return stats;
  }, [allNodes, hierarchies, legalEntities]);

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

  const handleAddFromLegalEntity = (
    parentNodeId: string | null,
    leCode: string
  ) => {
    const le = legalEntities.find((c) => c.code === leCode);
    const code = le?.code ?? leCode;
    const name = le?.name ?? "Legal Entity";

    const alreadyUsed = nodesForHierarchy.some(
      (n) => n.type === "ACCOUNT" && n.accountCode === code
    );
    if (alreadyUsed) {
      alert(
        `La legal entity ${code} è già presente nella gerarchia selezionata.`
      );
      return;
    }

    setAllNodes((prev) => {
      const current = prev.filter((n) => n.hierarchyId === effectiveId);
      const others = prev.filter((n) => n.hierarchyId !== effectiveId);

      const siblings = current.filter(
        (n) => (n.parentNodeId ?? null) === (parentNodeId ?? null)
      );
      const maxOrder = siblings.reduce(
        (m, n) => Math.max(m, n.order),
        0
      );

      const newNode: AccountHierarchyNode = {
        nodeId: `LENODE-${effectiveId}-${Date.now()}-${Math.random()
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
      const maxOrder = siblingsRoot.reduce(
        (m, n) => Math.max(m, n.order),
        0
      );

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
        n.nodeId === nodeId && n.type === "NODE"
          ? { ...n, code, name }
          : n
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
      await replaceLegalEntityHierarchyNodes(effectiveId, nodesForHierarchy);
      alert("Gerarchia Legal Entity salvata.");
    } catch (err: any) {
      console.error("Errore salvataggio gerarchia Legal Entity:", err);
      alert("Errore durante il salvataggio. Vedi console.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateHierarchy = async () => {
    const name = window.prompt("Nome nuova gerarchia Legal Entity:");
    if (!name || name.trim() === "") return;

    try {
      setSaving(true);
      const desc = window.prompt(
        "Descrizione (opzionale) per la nuova gerarchia:",
        ""
      );
      const h = await createLegalEntityHierarchy(
        name.trim(),
        desc && desc.trim() !== "" ? desc.trim() : null,
        hierarchies.length === 0
      );
      setHierarchies((prev) => [...prev, h]);
      setSelectedId(h.id);
    } catch (err: any) {
      console.error("Errore creazione gerarchia Legal Entity:", err);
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
      await deleteLegalEntityHierarchy(effectiveId);
      setHierarchies((prev) => prev.filter((x) => x.id !== effectiveId));
      setAllNodes((prev) => prev.filter((n) => n.hierarchyId !== effectiveId));
      const remaining = hierarchies.filter((x) => x.id !== effectiveId);
      setSelectedId(remaining[0]?.id ?? null);
    } catch (err: any) {
      console.error("Errore delete gerarchia Legal Entity:", err);
      alert("Errore durante l'eliminazione. Vedi console.");
    } finally {
      setSaving(false);
    }
  };

  if (loading && hierarchies.length === 0) {
    return (
      <div className="text-xs text-slate-400">
        Caricamento gerarchie Legal Entity...
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-xs text-rose-400">
        Errore nel caricamento delle gerarchie Legal Entity. Controlla la
        console.
      </div>
    );
  }

  if (hierarchies.length === 0) {
    return (
      <div className="flex flex-col gap-3 text-xs text-slate-400">
        <div>
          Nessuna gerarchia definita per le Legal Entity (dimension_type ={" "}
          <code>LEGAL_ENTITY</code>).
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
              {selectedHierarchy?.name ?? "Gerarchia Legal Entity"}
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
            <LegalEntityHierarchyCatalog
              usedCodes={usedCodesForSelected}
              legalEntities={legalEntities}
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
                codeFromDnD // qui è il codice della legal entity
              ) => handleAddFromLegalEntity(parent, codeFromDnD)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
