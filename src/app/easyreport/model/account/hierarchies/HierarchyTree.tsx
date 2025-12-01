"use client";

import React, { useMemo, useState, useEffect } from "react";
import { AccountHierarchyNode } from "./types";

type Props = {
  nodes: AccountHierarchyNode[];
  onChange: (updated: AccountHierarchyNode[]) => void;
  onAddNode: (code: string, name: string) => void; // nodo strutturale root
  onEditNode: (nodeId: string, code: string, name: string) => void;
  onDeleteNode: (nodeId: string) => void; // elimina nodo (usato per i conti)
  onAddNodeFromAccount: (parentNodeId: string | null, accountCode: string) => void;
};

type TreeNode = AccountHierarchyNode & {
  level: number;
  hasChildren: boolean;
  childCount: number;
  collapsed: boolean;
};

type EditMode =
  | null
  | {
      mode: "create" | "edit";
      nodeId?: string;
      code: string;
      name: string;
    };

export default function HierarchyTree({
  nodes,
  onChange,
  onAddNode,
  onEditNode,
  onDeleteNode,
  onAddNodeFromAccount,
}: Props) {
  const [dragNodeId, setDragNodeId] = useState<string | null>(null);
  const [dragOverNodeId, setDragOverNodeId] = useState<string | null>(null);
  const [dragOverRoot, setDragOverRoot] = useState(false);

  const [editMode, setEditMode] = useState<EditMode>(null);

  // stato per i nodi collassati
  const [collapsedNodeIds, setCollapsedNodeIds] = useState<Set<string>>(
    () => new Set()
  );

  // quando cambio gerarchia (props.nodes cambia completamente) resetto il collapse
  useEffect(() => {
    setCollapsedNodeIds(new Set());
  }, [nodes]);

  const { flatTree, childrenByParent } = useMemo(() => {
    const byParent = new Map<string | null, AccountHierarchyNode[]>();

    nodes.forEach((n) => {
      const key = n.parentNodeId ?? null;
      const list = byParent.get(key) ?? [];
      list.push(n);
      byParent.set(key, list);
    });

    // ordina i fratelli per "order"
    byParent.forEach((list) => {
      list.sort((a, b) => a.order - b.order);
    });

    const flat: TreeNode[] = [];

    const build = (parentId: string | null, level: number) => {
      const children = byParent.get(parentId) ?? [];
      children.forEach((child) => {
        const directChildren = byParent.get(child.nodeId) ?? [];
        const childHasChildren = directChildren.length > 0;
        const isCollapsed = collapsedNodeIds.has(child.nodeId);

        flat.push({
          ...child,
          level,
          hasChildren: childHasChildren,
          childCount: directChildren.length,
          collapsed: isCollapsed,
        });

        // se il nodo è collassato, non scendo nei figli
        if (!isCollapsed) {
          build(child.nodeId, level + 1);
        }
      });
    };

    build(null, 0);

    return { flatTree: flat, childrenByParent: byParent };
  }, [nodes, collapsedNodeIds]);

  const isDescendant = (
    candidateId: string,
    potentialAncestorId: string
  ): boolean => {
    const children = childrenByParent.get(potentialAncestorId) ?? [];
    for (const child of children) {
      if (child.nodeId === candidateId) return true;
      if (isDescendant(candidateId, child.nodeId)) return true;
    }
    return false;
  };

  const moveInto = (dragId: string, targetId: string | null) => {
    if (dragId === targetId) return;

    // se il target è un CONTO, non può essere padre
    if (targetId) {
      const targetNode = nodes.find((n) => n.nodeId === targetId);
      if (targetNode && targetNode.type === "ACCOUNT") {
        alert(
          "Un conto di movimento non può avere figli. Sposta il nodo sotto un nodo strutturale o a livello radice."
        );
        return;
      }
    }

    // evita cicli: non puoi spostare un nodo dentro un suo discendente
    if (targetId && isDescendant(targetId, dragId)) {
      console.warn("Operazione non consentita: creerebbe un ciclo");
      return;
    }

    const targetParentId = targetId;
    const siblings = nodes.filter(
      (n) => (n.parentNodeId ?? null) === targetParentId
    );
    const maxOrder = siblings.reduce((m, n) => Math.max(m, n.order), 0);

    const updated = nodes.map((n) =>
      n.nodeId === dragId
        ? {
            ...n,
            parentNodeId: targetParentId,
            order: maxOrder + 1, // lo mettiamo in fondo tra i fratelli
          }
        : n
    );

    onChange(updated);
  };

  const handleDropGeneric = (
    e: React.DragEvent<HTMLDivElement>,
    targetNodeId: string | null
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const accountCode = e.dataTransfer.getData("application/x-account");
    const nodeIdFromDnD = e.dataTransfer.getData("application/x-node");

    // se sto droppando su un conto, non è consentito avere figli sotto un conto
    if (targetNodeId) {
      const targetNode = nodes.find((n) => n.nodeId === targetNodeId);
      if (targetNode && targetNode.type === "ACCOUNT") {
        alert(
          "Un conto di movimento non può essere padre. Abbina il conto o sposta il nodo sotto un nodo strutturale."
        );
        return;
      }
    }

    // Drop di un conto proveniente dal catalogo
    if (accountCode) {
      onAddNodeFromAccount(targetNodeId, accountCode);
      setDragNodeId(null);
      setDragOverNodeId(null);
      setDragOverRoot(false);
      return;
    }

    // Spostamento di un nodo già esistente
    const effectiveDragId = nodeIdFromDnD || dragNodeId;
    if (effectiveDragId) {
      moveInto(effectiveDragId, targetNodeId);
    }

    setDragNodeId(null);
    setDragOverNodeId(null);
    setDragOverRoot(false);
  };

  const startCreateNode = () => {
    setEditMode({
      mode: "create",
      code: "",
      name: "",
    });
  };

  const startEditNode = (node: AccountHierarchyNode) => {
    setEditMode({
      mode: "edit",
      nodeId: node.nodeId,
      code: node.code,
      name: node.name,
    });
  };

  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMode) return;

    if (!editMode.code.trim() || !editMode.name.trim()) {
      alert("Codice e nome sono obbligatori.");
      return;
    }

    const code = editMode.code.trim();
    const name = editMode.name.trim();

    if (editMode.mode === "create") {
      onAddNode(code, name);
    } else if (editMode.mode === "edit" && editMode.nodeId) {
      onEditNode(editMode.nodeId, code, name);
    }

    setEditMode(null);
  };

  const toggleNodeCollapse = (nodeId: string) => {
    setCollapsedNodeIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  };

  const collapseAll = () => {
    const next = new Set<string>();
    // collasso tutti i nodi che hanno figli
    nodes.forEach((n) => {
      const children = childrenByParent.get(n.nodeId) ?? [];
      if (children.length > 0) {
        next.add(n.nodeId);
      }
    });
    setCollapsedNodeIds(next);
  };

  const expandAll = () => {
    setCollapsedNodeIds(new Set());
  };

  const handleDeleteClick = (node: AccountHierarchyNode) => {
    if (node.type !== "ACCOUNT") return;
    const ok = confirm(
      `Vuoi rimuovere il conto ${node.code} - ${node.name} dalla gerarchia?`
    );
    if (!ok) return;
    onDeleteNode(node.nodeId);
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-xs">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Titolo + tooltip */}
          <div className="relative inline-flex items-center gap-1 group">
            <span className="font-semibold text-slate-200">
              Struttura gerarchia
            </span>
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-800 text-[9px] text-slate-300 cursor-help">
              ?
            </span>
            <div className="pointer-events-none absolute left-0 top-full z-30 mt-1 hidden w-72 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-[10px] text-slate-200 shadow-xl group-hover:block">
              <p className="mb-1">
                • Aggiungi nodi strutturali con codice e nome.
              </p>
              <p className="mb-1">
                • Trascina un conto dal catalogo per aggiungerlo (una sola volta per gerarchia).
              </p>
              <p className="mb-1">
                • Trascina un nodo sopra un altro nodo strutturale per impostarlo come figlio,
                oppure nell&apos;area grigia per portarlo a livello radice.
              </p>
              <p className="mb-1">
                • I conti di movimento non possono avere figli: possono essere solo foglie.
              </p>
              <p>
                • Usa il triangolino per espandere/collassare singoli rami e i pulsanti
                in alto a destra per collassare o espandere tutta la gerarchia.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={startCreateNode}
            className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-100 hover:bg-slate-700"
          >
            + Aggiungi nodo
          </button>
        </div>
        <div className="space-x-1 text-[10px]">
          <button
            type="button"
            onClick={collapseAll}
            className="rounded-lg border border-slate-700 px-2 py-0.5 text-slate-200 hover:bg-slate-800"
          >
            Collassa tutto
          </button>
          <button
            type="button"
            onClick={expandAll}
            className="rounded-lg border border-slate-700 px-2 py-0.5 text-slate-200 hover:bg-slate-800"
          >
            Espandi tutto
          </button>
        </div>
      </div>

      {/* Form inline per crea/modifica nodo strutturale */}
      {editMode && (
        <form
          onSubmit={handleSubmitEdit}
          className="mb-2 flex flex-wrap items-end gap-2 rounded-lg border border-slate-700 bg-slate-950/60 p-2 text-[11px]"
        >
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-slate-400">Codice nodo</label>
            <input
              value={editMode.code}
              onChange={(e) =>
                setEditMode((prev) =>
                  prev ? { ...prev, code: e.target.value } : prev
                )
              }
              className="w-28 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
            />
          </div>
          <div className="flex min-w-[160px] flex-1 flex-col gap-1">
            <label className="text-[10px] text-slate-400">Nome nodo</label>
            <input
              value={editMode.name}
              onChange={(e) =>
                setEditMode((prev) =>
                  prev ? { ...prev, name: e.target.value } : prev
                )
              }
              className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
            />
          </div>
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              onClick={() => setEditMode(null)}
              className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
            >
              Annulla
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-medium text-white hover:bg-indigo-500"
            >
              {editMode.mode === "create" ? "Aggiungi" : "Salva"}
            </button>
          </div>
        </form>
      )}

      {/* Zona drop per portare il nodo (o il conto) a livello root */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOverRoot(true);
          setDragOverNodeId(null);
        }}
        onDragLeave={() => setDragOverRoot(false)}
        onDrop={(e) => handleDropGeneric(e, null)}
        className={`mb-1 rounded-lg border border-dashed px-2 py-1 text-[10px] ${
          dragOverRoot
            ? "border-indigo-500 bg-indigo-500/10 text-indigo-300"
            : "border-slate-700 bg-slate-950/40 text-slate-500"
        }`}
      >
        Rilascia qui per creare/spostare un nodo di primo livello
      </div>

      <div className="mt-2 max-h-80 overflow-auto rounded-lg border border-slate-800 bg-slate-950/40 px-2 py-1">
        {flatTree.length === 0 ? (
          <div className="py-4 text-center text-[11px] text-slate-500">
            Nessun nodo definito per questa gerarchia.
          </div>
        ) : (
          flatTree.map((node) => {
            const isDragOver = dragOverNodeId === node.nodeId;
            const isStructural = node.type === "NODE";

            return (
              <div
                key={node.nodeId}
                draggable
                onDragStart={(e) => {
                  setDragNodeId(node.nodeId);
                  e.dataTransfer.setData("application/x-node", node.nodeId);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragEnd={() => {
                  setDragNodeId(null);
                  setDragOverNodeId(null);
                  setDragOverRoot(false);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (node.nodeId !== dragNodeId) {
                    setDragOverNodeId(node.nodeId);
                    setDragOverRoot(false);
                  }
                }}
                onDrop={(e) => handleDropGeneric(e, node.nodeId)}
                className={`flex items-center justify-between py-0.5 text-[11px] ${
                  isDragOver
                    ? "rounded bg-indigo-500/20 text-indigo-100"
                    : "text-slate-100"
                }`}
                style={{ paddingLeft: node.level * 16 }}
              >
                <div className="flex items-center gap-2">
                  {node.hasChildren ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleNodeCollapse(node.nodeId);
                      }}
                      className="inline-flex h-4 w-4 items-center justify-center rounded hover:bg-slate-800"
                    >
                      <span className="text-[9px] text-slate-300">
                        {node.collapsed ? "▶" : "▼"}
                      </span>
                    </button>
                  ) : (
                    <span className="inline-block h-4 w-4" />
                  )}

                  <span
                    className={`inline-flex h-4 w-4 items-center justify-center rounded ${
                      isStructural ? "bg-slate-700/80" : "bg-emerald-600/70"
                    }`}
                  >
                    <span className="text-[9px] text-slate-100">
                      {isStructural ? "N" : "C"}
                    </span>
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {node.code}
                  </span>
                  <span
                    className={`truncate text-[11px] ${
                      node.hasChildren
                        ? "font-semibold text-slate-50"
                        : "text-slate-100"
                    }`}
                  >
                    {node.name}
                  </span>
                  {node.hasChildren && (
                    <span className="ml-1 rounded-full bg-slate-800 px-2 py-0.5 text-[9px] text-slate-300">
                      {node.childCount}
                    </span>
                  )}
                </div>

                <div className="ml-2 flex items-center gap-2">
                  {isStructural && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditNode(node);
                      }}
                      className="rounded px-2 py-0.5 text-[10px] text-indigo-300 hover:bg-slate-800"
                    >
                      Modifica
                    </button>
                  )}
                  {!isStructural && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteClick(node);
                      }}
                      className="rounded px-2 py-0.5 text-[10px] text-rose-300 hover:bg-slate-800"
                    >
                      Rimuovi
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
