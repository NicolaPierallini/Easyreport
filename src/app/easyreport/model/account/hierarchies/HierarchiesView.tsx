"use client";

import React, { useMemo, useState, useEffect } from "react";
import { AccountHierarchyNode, AccountHierarchy } from "./types";
import HierarchySidebar from "./HierarchySidebar";
import HierarchyCatalog from "./HierarchyCatalog";
import HierarchyTree from "./HierarchyTree";
import {
  fetchAccountHierarchies,
  fetchAllAccountHierarchyNodes,
  replaceHierarchyNodes,
  createAccountHierarchy,
  deleteAccountHierarchy,
} from "../../../../../lib/account-hierarchies-repository";

type HierarchyStats = {
  nodeCount: number;
  unboundAccountCount: number;
};

type AccountLite = {
  id: string;
  code: string;
  name: string;
  is_posting: boolean;
};

type Props = {
  accounts: AccountLite[]; // passati dalla pagina padre già dal DB
};

export default function HierarchiesView({ accounts }: Props) {
  const [hierarchies, setHierarchies] = useState<AccountHierarchy[]>([]);
  const [allNodes, setAllNodes] = useState<AccountHierarchyNode[]>([]);
  const [selectedHierarchyId, setSelectedHierarchyId] = useState<string | null>(
    null
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // caricamento iniziale da Supabase
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [hs, nodes] = await Promise.all([
          fetchAccountHierarchies(),
          fetchAllAccountHierarchyNodes(),
        ]);

        setHierarchies(hs);
        setAllNodes(nodes);

        if (!selectedHierarchyId && hs.length > 0) {
          const def = hs.find((h) => h.isDefault);
          setSelectedHierarchyId((def ?? hs[0]).id);
        }
      } catch (err: unknown) {
        // log più leggibile
        try {
          console.error("Errore caricamento gerarchie RAW:", {
            value: err,
            type: typeof err,
            json:
              typeof err === "object" && err !== null
                ? JSON.stringify(err, null, 2)
                : String(err),
          });
        } catch {
          console.error("Errore caricamento gerarchie RAW (stringify fallita):", err);
        }

        let realError: Error;
        if (err instanceof Error) {
          realError = err;
        } else if (typeof err === "string") {
          realError = new Error(err);
        } else {
          realError = new Error(
            "Errore generico nel caricamento delle gerarchie."
          );
        }

        setError(realError);
      } finally {
        setLoading(false);
      }
    };

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // solo al mount

  const postingAccounts = useMemo(
    () => accounts.filter((a) => a.is_posting),
    [accounts]
  );

  const effectiveHierarchyId =
    selectedHierarchyId ?? (hierarchies[0]?.id ?? "");

  const nodesForHierarchy = allNodes.filter(
    (n) => n.hierarchyId === effectiveHierarchyId
  );

  const selectedHierarchy = hierarchies.find(
    (h) => h.id === effectiveHierarchyId
  );

  // statistica: per ogni gerarchia, numero nodi e numero conti di movimento non abbinati
  const statsByHierarchyId: Record<string, HierarchyStats> = useMemo(() => {
    const stats: Record<string, HierarchyStats> = {};

    for (const h of hierarchies) {
      const nodes = allNodes.filter((n) => n.hierarchyId === h.id);
      const usedCodes = new Set(
        nodes
          .filter((n) => n.type === "ACCOUNT" && n.accountCode)
          .map((n) => n.accountCode as string)
      );

      const unboundCount = postingAccounts.filter(
        (acc) => !usedCodes.has(acc.code)
      ).length;

      stats[h.id] = {
        nodeCount: nodes.length,
        unboundAccountCount: unboundCount,
      };
    }

    return stats;
  }, [allNodes, hierarchies, postingAccounts]);

  // conti già abbinati nella gerarchia selezionata → li escludiamo dal catalogo
  const usedAccountCodesForSelected = useMemo(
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

  const handleChangeNodes = (
    updatedNodesForHierarchy: AccountHierarchyNode[]
  ) => {
    setAllNodes((prev) => {
      const others = prev.filter(
        (n) => n.hierarchyId !== effectiveHierarchyId
      );
      return [...others, ...updatedNodesForHierarchy];
    });
  };

  // Aggiunge un nodo CONTO dal catalogo – un conto può comparire UNA SOLA VOLTA per gerarchia
  const handleAddNodeFromAccount = (
    parentNodeId: string | null,
    accountCode: string
  ) => {
    const account = accounts.find((a) => a.code === accountCode);

    const code = account?.code ?? accountCode;
    const name = account?.name ?? "Conto sconosciuto";

    // controllo duplicato nella gerarchia corrente
    const alreadyUsed = nodesForHierarchy.some(
      (n) => n.type === "ACCOUNT" && n.accountCode === code
    );
    if (alreadyUsed) {
      alert(
        `Il conto ${code} è già presente nella gerarchia selezionata e non può essere abbinato a più nodi.`
      );
      return;
    }

    setAllNodes((prev) => {
      const current = prev.filter(
        (n) => n.hierarchyId === effectiveHierarchyId
      );
      const others = prev.filter(
        (n) => n.hierarchyId !== effectiveHierarchyId
      );

      const siblings = current.filter(
        (n) => (n.parentNodeId ?? null) === (parentNodeId ?? null)
      );
      const maxOrder = siblings.reduce((m, n) => Math.max(m, n.order), 0);

      const newNode: AccountHierarchyNode = {
        nodeId: `ACC-${effectiveHierarchyId}-${Date.now()}-${Math.random()
          .toString(16)
          .slice(2, 8)}`,
        hierarchyId: effectiveHierarchyId,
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

  // Aggiunge un nodo strutturale (root)
  const handleAddStructuralNode = (code: string, name: string) => {
    setAllNodes((prev) => {
      const current = prev.filter(
        (n) => n.hierarchyId === effectiveHierarchyId
      );
      const others = prev.filter(
        (n) => n.hierarchyId !== effectiveHierarchyId
      );

      const siblingsRoot = current.filter((n) => n.parentNodeId === null);
      const maxOrder = siblingsRoot.reduce((m, n) => Math.max(m, n.order), 0);

      const newNode: AccountHierarchyNode = {
        nodeId: `NODE-${effectiveHierarchyId}-${Date.now()}-${Math.random()
          .toString(16)
          .slice(2, 8)}`,
        hierarchyId: effectiveHierarchyId,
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

  // Modifica codice + nome di un nodo strutturale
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

  // Elimina un nodo (per ora solo leaf; se vuoi puoi fare anche delete ricorsivo)
  const handleDeleteNode = (nodeId: string) => {
    setAllNodes((prev) => prev.filter((n) => n.nodeId !== nodeId));
  };

  const handleSave = async () => {
    if (!effectiveHierarchyId) return;
    setSaving(true);
    try {
      await replaceHierarchyNodes(effectiveHierarchyId, nodesForHierarchy);
      alert("Gerarchia salvata su Supabase.");
    } catch (err: any) {
      console.error("Errore salvataggio gerarchia:", err);
      alert("Errore durante il salvataggio della gerarchia. Vedi console.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateHierarchy = async () => {
    const name = window.prompt("Nome nuova gerarchia:");
    if (!name || name.trim() === "") return;

    try {
      setSaving(true);

      const desc = window.prompt(
        "Descrizione (opzionale) per la nuova gerarchia:",
        ""
      );

      const newH = await createAccountHierarchy(
        name.trim(),
        desc && desc.trim() !== "" ? desc.trim() : null
      );

      setHierarchies((prev) => [...prev, newH]);
      setSelectedHierarchyId(newH.id);
      // nessun nodo iniziale
    } catch (err: any) {
      console.error("Errore creazione gerarchia:", err);
      alert("Errore durante la creazione della gerarchia. Vedi console.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHierarchy = async () => {
    if (!effectiveHierarchyId) return;

    const hierarchyToDelete = hierarchies.find(
      (h) => h.id === effectiveHierarchyId
    );
    if (!hierarchyToDelete) return;

    const ok = window.confirm(
      `Vuoi davvero eliminare la gerarchia "${hierarchyToDelete.name}"?\n` +
        "L'operazione rimuoverà anche tutti i nodi associati."
    );
    if (!ok) return;

    try {
      setSaving(true);
      await deleteAccountHierarchy(effectiveHierarchyId);

      setHierarchies((prev) =>
        prev.filter((h) => h.id !== effectiveHierarchyId)
      );
      setAllNodes((prev) =>
        prev.filter((n) => n.hierarchyId !== effectiveHierarchyId)
      );

      // seleziono la prima gerarchia rimasta, se c'è
      const remaining = hierarchies.filter(
        (h) => h.id !== effectiveHierarchyId
      );
      setSelectedHierarchyId(remaining[0]?.id ?? null);
    } catch (err: any) {
      console.error("Errore eliminazione gerarchia:", err);
      alert("Errore durante l'eliminazione della gerarchia. Vedi console.");
    } finally {
      setSaving(false);
    }
  };

  if (loading && hierarchies.length === 0) {
    return (
      <div className="text-xs text-slate-400">
        Caricamento gerarchie da Supabase...
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-xs text-rose-400">
        <div>Errore nel caricamento delle gerarchie.</div>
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
      <div className="flex h-full flex-col gap-3 text-xs text-slate-400">
        <div>
          Nessuna gerarchia definita nella tabella{" "}
          <code className="rounded bg-slate-900 px-1 py-0.5 text-[10px]">
            account_hierarchies
          </code>
          .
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
      {/* Sidebar gerarchie */}
      <div className="w-64 shrink-0">
        <HierarchySidebar
          hierarchies={hierarchies}
          selectedId={effectiveHierarchyId}
          onSelect={setSelectedHierarchyId}
          stats={statsByHierarchyId}
          onCreate={handleCreateHierarchy}
        />
      </div>

      {/* Editor gerarchia */}
      <div className="flex flex-1 flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              {selectedHierarchy?.name ?? "Gerarchia"}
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
              disabled={saving || !effectiveHierarchyId}
              className="rounded-xl border border-rose-600/60 px-3 py-1.5 text-[11px] font-medium text-rose-300 hover:bg-rose-600/10 disabled:opacity-50"
            >
              Elimina
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !effectiveHierarchyId}
              className="rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {saving ? "Salvataggio..." : "Salva gerarchia"}
            </button>
          </div>
        </div>

        <div className="flex flex-1 gap-4">
          <div className="w-72 shrink-0">
            <HierarchyCatalog
              usedAccountCodes={usedAccountCodesForSelected}
              accounts={accounts}
            />
          </div>
          <div className="flex-1">
            <HierarchyTree
              nodes={nodesForHierarchy}
              onChange={handleChangeNodes}
              onAddNode={handleAddStructuralNode}
              onEditNode={handleEditStructuralNode}
              onDeleteNode={handleDeleteNode}
              onAddNodeFromAccount={handleAddNodeFromAccount}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
