"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  DbReportRow,
  ReportRowInput,
  ReportType,
} from "@/lib/report-rows-repository";

type DbDimensionHierarchy = {
  id: string;
  name: string;
  description: string | null;
  dimension_type: string;
  is_default: boolean;
};

type DbHierarchyNode = {
  node_id: string;
  parent_node_id: string | null;
  code: string;
  name: string;
  node_type: string; // 'NODE' | 'ACCOUNT'
  order: number;
};

type GeneratedRowBlueprint = {
  node: DbHierarchyNode;
  level: number;
  row_type: "SIMPLE" | "SUBTOTAL";
};

/**
 * Costruisce la lista flat di righe (simple + subtotal) a partire dai nodi di una gerarchia.
 * - foglie (node_type = 'ACCOUNT') -> SIMPLE
 * - nodi interni (node_type = 'NODE') -> SUBTOTAL alla fine del proprio blocco
 *   (solo se il nodo ha generato almeno una riga nei figli)
 */
function buildRowBlueprintsFromHierarchy(
  nodes: DbHierarchyNode[],
  rootNodeId: string | null
): GeneratedRowBlueprint[] {
  const byId = new Map<string, DbHierarchyNode>();
  const childrenByParent = new Map<string | null, DbHierarchyNode[]>();

  for (const n of nodes) {
    byId.set(n.node_id, n);
    const parentKey = n.parent_node_id;
    if (!childrenByParent.has(parentKey)) {
      childrenByParent.set(parentKey, []);
    }
    childrenByParent.get(parentKey)!.push(n);
  }

  // ordiniamo i figli per "order" (e in fallback per code)
  for (const [parent, list] of childrenByParent) {
    list.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.code.localeCompare(b.code);
    });
  }

  const result: GeneratedRowBlueprint[] = [];

  const visit = (node: DbHierarchyNode, depth: number) => {
    const children = childrenByParent.get(node.node_id) ?? [];

    if (node.node_type === "ACCOUNT") {
      // foglia -> riga semplice
      result.push({
        node,
        level: depth,
        row_type: "SIMPLE",
      });
      return;
    }

    // nodo interno -> prima i figli, poi (eventuale) subtotal
    const beforeCount = result.length;
    for (const child of children) {
      visit(child, depth + 1);
    }

    if (result.length > beforeCount) {
      // solo se ha generato almeno una riga nel sottoalbero
      result.push({
        node,
        level: depth,
        row_type: "SUBTOTAL",
      });
    }
  };

  if (rootNodeId) {
    const root = byId.get(rootNodeId);
    if (root) {
      visit(root, 0);
    }
  } else {
    const roots = childrenByParent.get(null) ?? [];
    for (const r of roots) {
      visit(r, 0);
    }
  }

  return result;
}

type EditingMode = "NONE" | "CREATE" | "EDIT";

const emptyInput: ReportRowInput = {
  report_type: "PNL",
  layout_code: "ANNUAL",
  row_code: "",
  label: "",
  order_index: 10,
  level: 0,
  is_subtotal: false,
  row_type: "SIMPLE",          // NEW
  formula_expression: null,    // NEW
  invert_sign: false,
  account_hierarchy_id: null,
  account_hierarchy_node_id: null,
  account_code_filter: null,
};

export default function ReportLayoutsPage() {
  const [reportType, setReportType] = useState<ReportType>("PNL");
  const [layoutCode, setLayoutCode] = useState<string>("ANNUAL");

  const [rows, setRows] = useState<DbReportRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingMode, setEditingMode] = useState<EditingMode>("NONE");
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [form, setForm] = useState<ReportRowInput>(emptyInput);
  const [accountCodesInput, setAccountCodesInput] = useState<string>("");

  const [hierarchies, setHierarchies] = useState<DbDimensionHierarchy[]>([]);
  const [hierarchyNodes, setHierarchyNodes] = useState<DbHierarchyNode[]>([]);
  const [loadingHierarchies, setLoadingHierarchies] = useState(false);
  const [loadingNodes, setLoadingNodes] = useState(false);
  const [hierarchyError, setHierarchyError] = useState<string | null>(null);
   // --- NUOVI STATE per "aprire da gerarchia" ---
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkHierarchyId, setBulkHierarchyId] = useState<string>("");
  const [bulkNodes, setBulkNodes] = useState<DbHierarchyNode[]>([]);
  const [bulkLoadingNodes, setBulkLoadingNodes] = useState(false);
  const [bulkNodeError, setBulkNodeError] = useState<string | null>(null);
  const [bulkRootNodeId, setBulkRootNodeId] = useState<string | null>(null);

  const loadRows = async () => {
    setLoading(true);
    setError(null);
    try {
      const url = `/api/report-rows?reportType=${reportType}&layoutCode=${layoutCode}`;
      const res = await fetch(url);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || body.details || "Errore sconosciuto");
      }
      const data = (await res.json()) as DbReportRow[];
      setRows(data);
    } catch (err: any) {
      console.error("Errore caricamento layout:", err);
      setError(err.message || "Errore caricamento layout");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRows();
  }, [reportType, layoutCode]);

  // Carica le gerarchie ACCOUNT all'avvio
  useEffect(() => {
    const loadHierarchies = async () => {
      setLoadingHierarchies(true);
      setHierarchyError(null);
      try {
        const res = await fetch(
          "/api/dimension-hierarchies?dimensionType=ACCOUNT"
        );
        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || "Errore caricamento gerarchie");
        }
        const data = (await res.json()) as DbDimensionHierarchy[];
        setHierarchies(data);
      } catch (err: any) {
        console.error("Errore caricamento gerarchie account:", err);
        setHierarchyError(
          err.message || "Errore caricamento gerarchie account"
        );
      } finally {
        setLoadingHierarchies(false);
      }
    };

    loadHierarchies();
  }, []);

  // Quando cambio gerarchia, carico i nodi corrispondenti
  useEffect(() => {
    const hierarchyId = form.account_hierarchy_id;

    // reset lista nodi ogni volta che cambio gerarchia
    setHierarchyNodes([]);

    if (!hierarchyId) return;

    const loadNodes = async () => {
      setLoadingNodes(true);
      setHierarchyError(null);
      try {
        const res = await fetch(
          `/api/dimension-hierarchies/${hierarchyId}/nodes`
        );
        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || "Errore caricamento nodi gerarchia");
        }
        const data = (await res.json()) as DbHierarchyNode[];
        setHierarchyNodes(data);
      } catch (err: any) {
        console.error("Errore caricamento nodi gerarchia:", err);
        setHierarchyError(
          err.message || "Errore caricamento nodi gerarchia"
        );
      } finally {
        setLoadingNodes(false);
      }
    };

    loadNodes();
  }, [form.account_hierarchy_id]);

    // Carica i nodi per la gerarchia scelta nel pannello "Apri da gerarchia"
  useEffect(() => {
    if (!bulkHierarchyId) {
      setBulkNodes([]);
      setBulkRootNodeId(null);
      return;
    }

    const loadBulkNodes = async () => {
      setBulkLoadingNodes(true);
      setBulkNodeError(null);
      try {
        const res = await fetch(`/api/dimension-hierarchies/${bulkHierarchyId}/nodes`);
        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || "Errore caricamento nodi gerarchia");
        }
        const data = (await res.json()) as DbHierarchyNode[];
        setBulkNodes(data);
      } catch (err: any) {
        console.error("Errore caricamento nodi gerarchia (bulk):", err);
        setBulkNodeError(err.message || "Errore caricamento nodi gerarchia");
      } finally {
        setBulkLoadingNodes(false);
      }
    };

    loadBulkNodes();
  }, [bulkHierarchyId]);

  const selectedRow = useMemo(
    () => rows.find((r) => r.id === editingRowId) || null,
    [rows, editingRowId]
  );

  const startCreate = () => {
    setEditingMode("CREATE");
    setEditingRowId(null);
    setForm({
      ...emptyInput,
      report_type: reportType,
      layout_code: layoutCode,
      order_index: rows.length ? rows[rows.length - 1].order_index + 10 : 10,
    });
    setAccountCodesInput("");
  };

  const startEdit = (row: DbReportRow) => {
    setEditingMode("EDIT");
    setEditingRowId(row.id);
    setForm({
      report_type: row.report_type,
      layout_code: row.layout_code,
      row_code: row.row_code,
      label: row.label,
      order_index: row.order_index,
      level: row.level,
      is_subtotal: row.is_subtotal,
      row_type: row.row_type ?? (row.is_subtotal ? "SUBTOTAL" : "SIMPLE"),
      formula_expression: row.formula_expression ?? null,
      invert_sign: row.invert_sign,
      account_hierarchy_id: row.account_hierarchy_id,
      account_hierarchy_node_id: row.account_hierarchy_node_id,
      account_code_filter: row.account_code_filter,
    });
    setAccountCodesInput((row.account_code_filter || []).join(", "));
  };

  const cancelEdit = () => {
    setEditingMode("NONE");
    setEditingRowId(null);
    setForm(emptyInput);
    setAccountCodesInput("");
  };

  const parseAccountCodes = (value: string): string[] | null => {
    const arr = value
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    return arr.length ? arr : null;
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setError(null);

     const payload: ReportRowInput = {
        ...form,
        // is_subtotal sempre derivato dal tipo
        is_subtotal: (form.row_type ?? (form.is_subtotal ? "SUBTOTAL" : "SIMPLE")) === "SUBTOTAL",
        row_type: form.row_type ?? (form.is_subtotal ? "SUBTOTAL" : "SIMPLE"),
        formula_expression:
          (form.row_type ?? "SIMPLE") === "FORMULA"
            ? ((form.formula_expression || "").trim() || null)
            : null,
        account_code_filter: parseAccountCodes(accountCodesInput),
      };

      if (editingMode === "CREATE") {
        // CREATE
        const res = await fetch("/api/report-rows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const text = await res.text();
          console.error("Create report_row failed. Raw response:", text);

          let body: any = {};
          try {
            body = JSON.parse(text);
          } catch {
            // ignore
          }

          throw new Error(
            body.error ||
              body.details ||
              text ||
              "Errore creazione riga layout (nessun dettaglio dal server)"
          );
        }
      } else if (editingMode === "EDIT") {
        // EDIT
        const effectiveId = editingRowId || selectedRow?.id;

        if (!effectiveId || effectiveId === "undefined" || effectiveId === "null") {
          console.error("Edit mode ma ID riga non valido:", {
            editingRowId,
            selectedRow,
          });
          throw new Error(
            "ID riga non valido durante l'aggiornamento (editingRowId undefined/null)"
          );
        }

        const res = await fetch(`/api/report-rows/${effectiveId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const text = await res.text();
          console.error("Update report_row failed. Raw response:", text);

          let body: any = {};
          try {
            body = JSON.parse(text);
          } catch {
            // ignore
          }

          throw new Error(
            body.error ||
              body.details ||
              text ||
              "Errore aggiornamento riga layout (nessun dettaglio dal server)"
          );
        }
      }

      await loadRows();
      cancelEdit();
    } catch (err: any) {
      console.error("Errore salvataggio riga layout:", err);
      setError(err.message || "Errore salvataggio riga layout");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (row: DbReportRow) => {
    if (!confirm(`Vuoi eliminare la riga "${row.label}" (${row.row_code})?`))
      return;

    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`/api/report-rows/${row.id}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 204) {
        const text = await res.text();
        console.error("Delete report_row failed. Raw response:", text);

        let body: any = {};
        try {
          body = JSON.parse(text);
        } catch {
          // non era JSON, va bene così
        }

        throw new Error(
          body.error ||
            body.details ||
            text ||
            "Errore eliminazione riga layout (nessun dettaglio dal server)"
        );
      }

      await loadRows();
      if (editingRowId === row.id) {
        cancelEdit();
      }
    } catch (err: any) {
      console.error("Errore eliminazione riga layout:", err);
      setError(err.message || "Errore eliminazione riga layout");
    } finally {
      setLoading(false);
    }
  };

    const handleGenerateFromHierarchy = async () => {
    try {
      if (!bulkHierarchyId) {
        setError("Seleziona una gerarchia per generare le righe.");
        return;
      }

      if (!bulkNodes.length) {
        setError(
          "La gerarchia selezionata non ha nodi caricati (o non sono stati ancora caricati)."
        );
        return;
      }

      const blueprints = buildRowBlueprintsFromHierarchy(
        bulkNodes,
        bulkRootNodeId
      );

      if (!blueprints.length) {
        setError(
          "Nessuna riga generata dalla gerarchia. Verifica che il nodo radice abbia figli/conti."
        );
        return;
      }

      // Conferma: sovrascrivo completamente le righe del layout corrente
      if (
        rows.length > 0 &&
        !confirm(
          `Questa operazione eliminerà tutte le ${rows.length} righe esistenti per ${reportType}/${layoutCode} e le rimpiazzerà con quelle generate dalla gerarchia. Vuoi continuare?`
        )
      ) {
        return;
      }

      setLoading(true);
      setError(null);

      // 1) Elimina tutte le righe esistenti del layout corrente
      for (const r of rows) {
        const resDel = await fetch(`/api/report-rows/${r.id}`, {
          method: "DELETE",
        });
        if (!resDel.ok && resDel.status !== 204) {
          const text = await resDel.text();
          throw new Error(
            `Errore eliminazione riga "${r.label}" (${r.row_code}): ${text || resDel.statusText}`
          );
        }
      }

            // 2) Crea le nuove righe
      let orderIndex = 10;

      for (const blueprint of blueprints) {
        const isSubtotal = blueprint.row_type === "SUBTOTAL";

        const payload: ReportRowInput = {
          report_type: reportType,
          layout_code: layoutCode,
          row_code: blueprint.node.code,
          label: blueprint.node.name,
          order_index: orderIndex, // ✅ usa la variabile corretta
          level: blueprint.level,
          is_subtotal: isSubtotal,
          row_type: isSubtotal ? "SUBTOTAL" : "SIMPLE",
          formula_expression: null,
          invert_sign: false,
          account_hierarchy_id: isSubtotal ? null : bulkHierarchyId,
          account_hierarchy_node_id: isSubtotal
            ? null
            : blueprint.node.node_id,
          account_code_filter: null,
        };

        const res = await fetch("/api/report-rows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const text = await res.text();
          throw new Error(
            `Errore creazione riga "${payload.label}" (${payload.row_code}): ` +
              (text || res.statusText)
          );
        }

        orderIndex += 10;
      }

      await loadRows();
      setBulkOpen(false);
    } catch (err: any) {
      console.error("Errore generazione righe da gerarchia:", err);
      setError(err.message || "Errore generazione righe da gerarchia");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-100">
          Configurazione layout report (P&amp;L / BS)
        </h1>
        <p className="text-sm text-slate-400">
          Gestisci le righe dei report (P&amp;L e Stato Patrimoniale) per ciascun
          layout (annuale, mensile). Ogni riga è collegata a un nodo di gerarchia
          o a una lista di conti.
        </p>
      </header>

      {/* SELEZIONE CONTESTO */}
            <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 flex flex-wrap items-center gap-4">
        <label className="flex flex-col text-xs text-slate-400 gap-1">
          Report type
          <select
            className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-sm"
            value={reportType}
            onChange={(e) => {
              setReportType(e.target.value as ReportType);
              setEditingMode("NONE");
            }}
          >
            <option value="PNL">P&amp;L</option>
            <option value="BS">Balance Sheet</option>
          </select>
        </label>

        <label className="flex flex-col text-xs text-slate-400 gap-1">
          Layout
          <select
            className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-sm"
            value={layoutCode}
            onChange={(e) => {
              setLayoutCode(e.target.value);
              setEditingMode("NONE");
            }}
          >
            <option value="ANNUAL">Annual</option>
            <option value="MONTHLY">Monthly</option>
          </select>
        </label>

        {/* Bottoni azione a destra */}
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBulkOpen((prev) => !prev)}
            className="rounded-md border border-slate-600 px-4 py-1.5 text-sm text-slate-100 hover:bg-slate-800"
            disabled={loading}
          >
            Apri da gerarchia
          </button>

          <button
            type="button"
            onClick={startCreate}
            className="rounded-md bg-indigo-600 hover:bg-indigo-500 px-4 py-1.5 text-sm font-medium text-white"
            disabled={loading}
          >
            + Nuova riga
          </button>
        </div>
      </section>

            {bulkOpen && (
        <section className="mt-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-200">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1">
              Gerarchia account
              <select
                className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-xs"
                value={bulkHierarchyId}
                onChange={(e) => {
                  setBulkHierarchyId(e.target.value);
                  setBulkRootNodeId(null);
                }}
              >
                <option value="">(Seleziona una gerarchia)</option>
                {hierarchies.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} {h.is_default ? "(default)" : ""}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              Nodo radice (opzionale)
              <select
                className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-xs"
                value={bulkRootNodeId ?? ""}
                onChange={(e) =>
                  setBulkRootNodeId(e.target.value || null)
                }
                disabled={!bulkHierarchyId || bulkLoadingNodes}
              >
                <option value="">
                  {!bulkHierarchyId
                    ? "Seleziona prima una gerarchia"
                    : bulkLoadingNodes
                    ? "Caricamento nodi..."
                    : "(Radice intera gerarchia)"}
                </option>
                {bulkNodes.map((n) => (
                  <option key={n.node_id} value={n.node_id}>
                    {n.code} - {n.name} [{n.node_type}]
                  </option>
                ))}
              </select>
            </label>

            <div className="flex gap-2 ml-auto">
              <button
                type="button"
                onClick={handleGenerateFromHierarchy}
                className="rounded-md bg-emerald-600 hover:bg-emerald-500 px-3 py-1 text-xs font-medium text-white disabled:opacity-50"
                disabled={loading || !bulkHierarchyId || bulkLoadingNodes}
              >
                Genera righe dal tree
              </button>
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="rounded-md border border-slate-600 px-3 py-1 text-xs text-slate-200"
              >
                Chiudi
              </button>
            </div>
          </div>

          {bulkNodeError && (
            <div className="mt-2 text-[11px] text-red-300">
              {bulkNodeError}
            </div>
          )}
        </section>
      )}

      {/* ERRORI */}
      {error && (
        <div className="rounded-md border border-red-500/60 bg-red-950/40 px-4 py-2 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* LISTA + DRAWER */}
      <div className="relative">
        {/* LISTA RIGHE */}
        <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          <h2 className="text-sm font-semibold text-slate-200 mb-2">
            Righe del layout
          </h2>
          {loading && rows.length === 0 && (
            <div className="text-sm text-slate-400">Caricamento...</div>
          )}
          {!loading && rows.length === 0 && (
            <div className="text-sm text-slate-500">
              Nessuna riga configurata per {reportType} / {layoutCode}. Crea la
              prima riga.
            </div>
          )}

          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-1 pr-2 text-left">Ord</th>
                    <th className="py-1 pr-2 text-left">Code</th>
                    <th className="py-1 pr-2 text-left">Etichetta</th>
                    <th className="py-1 pr-2 text-left">Lvl</th>
                    <th className="py-1 pr-2 text-center">Formula</th>
                    <th className="py-1 pr-2 text-center">Invert</th>
                    <th className="py-1 pr-2 text-left">Mapping</th>
                    <th className="py-1 pl-2 text-right">Azioni</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900">
                  {rows.map((r) => {
                    const mappingDesc = r.account_hierarchy_id
                      ? `Gerarchia: ${r.account_hierarchy_id} / nodo: ${
                          r.account_hierarchy_node_id ?? "-"
                        }`
                      : r.account_code_filter && r.account_code_filter.length
                      ? `Account: ${r.account_code_filter.join(", ")}`
                      : "Nessun mapping";

                    return (
                      <tr
                        key={r.id}
                        className={`hover:bg-slate-900/70 cursor-pointer ${
                          r.id === editingRowId ? "bg-slate-900/60" : ""
                        }`}
                        onClick={() => startEdit(r)}
                      >
                        <td className="py-1 pr-2 text-slate-300">
                          {r.order_index}
                        </td>
                        <td className="py-1 pr-2 text-slate-300">
                          {r.row_code}
                        </td>
                        <td className="py-1 pr-2 text-slate-200">
                          {"\u00A0".repeat(r.level * 2)}
                          {r.label}
                        </td>
                        <td className="py-1 pr-2 text-slate-400">{r.level}</td>
                        <td className="py-1 pr-2 text-center text-[10px]">
                          {r.row_type === "SUBTOTAL"
                            ? "✓"
                            : r.row_type === "FORMULA"
                            ? "✓"
                            : ""}
                        </td>
                        <td className="py-1 pr-2 text-center">
                          {r.invert_sign ? "✓" : ""}
                        </td>
                        <td className="py-1 pr-2 text-[10px] text-slate-400">
                          {mappingDesc}
                        </td>
                        <td className="py-1 pl-2 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              startEdit(r);
                            }}
                            className="text-xs text-indigo-300 hover:text-indigo-200 mr-3"
                          >
                            Modifica
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(r);
                            }}
                            className="text-xs text-red-300 hover:text-red-200"
                          >
                            Elimina
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* DRAWER LATERALE */}
        {editingMode !== "NONE" && (
          <aside className="fixed inset-y-0 right-0 w-full max-w-md bg-slate-950 border-l border-slate-800 shadow-xl z-40 flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <h2 className="text-sm font-semibold text-slate-200">
                {editingMode === "CREATE"
                  ? "Nuova riga"
                  : editingMode === "EDIT"
                  ? `Modifica riga ${selectedRow?.row_code ?? ""}`
                  : "Dettaglio riga"}
              </h2>
              <button
                type="button"
                onClick={cancelEdit}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Chiudi
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 text-xs text-slate-300">
              <form
                className="flex flex-col gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSave();
                }}
              >
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    Row code
                    <input
                      type="text"
                      className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-xs"
                      value={form.row_code}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          row_code: e.target.value,
                        }))
                      }
                      required
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    Etichetta
                    <input
                      type="text"
                      className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-xs"
                      value={form.label}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          label: e.target.value,
                        }))
                      }
                      required
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    Ordine
                    <input
                      type="number"
                      className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-xs"
                      value={form.order_index}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          order_index: Number(e.target.value),
                        }))
                      }
                      required
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    Livello
                    <input
                      type="number"
                      className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-xs"
                      value={form.level}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          level: Number(e.target.value),
                        }))
                      }
                      required
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    Tipo riga
                    <select
                      className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-xs"
                      value={form.row_type}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          row_type: e.target.value as ReportRowInput["row_type"],
                        }))
                      }
                    >
                      <option value="SIMPLE">Riga semplice</option>
                      <option value="SUBTOTAL">Subtotale</option>
                      <option value="FORMULA">Formula</option>
                    </select>
                  </label>

                  <label className="inline-flex items-center gap-1 mt-5">
                    <input
                      type="checkbox"
                      className="h-3 w-3 rounded border-slate-600 bg-slate-950"
                      checked={form.invert_sign}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          invert_sign: e.target.checked,
                        }))
                      }
                    />
                    <span>Inverti segno</span>
                  </label>
                </div>

                {/* Campo formula (solo se row_type = FORMULA) */}
                {form.row_type === "FORMULA" && (
                  <div className="mt-2">
                    <label className="flex flex-col gap-1">
                      Formula
                      <textarea
                        className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-xs min-h-[60px]"
                        placeholder="Es: RICAVI - COSTI, usando i row_code delle righe (es. R100 - R200 + R300)"
                        value={form.formula_expression ?? ""}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            formula_expression: e.target.value,
                          }))
                        }
                      />
                      <span className="text-[10px] text-slate-500 mt-1">
                        Usa i <span className="font-mono">row_code</span> delle righe già
                        definite, ad esempio: <span className="font-mono">R100 + R200 - R300</span>.
                      </span>
                    </label>
                  </div>
                )}


                <hr className="border-slate-800" />

                <div className="space-y-2">
                  <div className="text-[11px] text-slate-400">
                    <span className="font-semibold">
                      Mapping verso le dimensioni
                    </span>{" "}
                    – usa{" "}
                    <span className="font-mono">
                      account_hierarchy_id / node_id
                    </span>{" "}
                    per collegarti a un nodo di gerarchia, oppure specifica una
                    lista di <em>account_code</em> (oppure entrambi).
                  </div>

                  {/* Select gerarchia */}
                  <label className="flex flex-col gap-1">
                    Gerarchia account
                    <select
                      className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-xs"
                      value={form.account_hierarchy_id ?? ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          account_hierarchy_id: e.target.value || null,
                          account_hierarchy_node_id: null,
                        }))
                      }
                    >
                      <option value="">(Nessuna)</option>
                      {hierarchies.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} {h.is_default ? "(default)" : ""}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* Select nodo */}
                  <label className="flex flex-col gap-1">
                    Nodo gerarchia
                    <select
                      className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-xs"
                      value={form.account_hierarchy_node_id ?? ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          account_hierarchy_node_id: e.target.value || null,
                        }))
                      }
                      disabled={!form.account_hierarchy_id || loadingNodes}
                    >
                      <option value="">
                        {!form.account_hierarchy_id
                          ? "Seleziona prima una gerarchia"
                          : loadingNodes
                          ? "Caricamento nodi..."
                          : "(Nessun nodo selezionato)"}
                      </option>
                      {hierarchyNodes.map((n) => (
                        <option key={n.node_id} value={n.node_id}>
                          {n.code} - {n.name} [{n.node_type}]
                        </option>
                      ))}
                    </select>
                  </label>

                  {hierarchyError && (
                    <div className="text-[11px] text-red-300">
                      {hierarchyError}
                    </div>
                  )}

                  {/* Lista account codes */}
                  <label className="flex flex-col gap-1">
                    Lista account (codici, separati da virgola)
                    <input
                      type="text"
                      className="rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-xs"
                      placeholder="es. 400000, 400010, 400020"
                      value={accountCodesInput}
                      onChange={(e) => setAccountCodesInput(e.target.value)}
                    />
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="rounded-md border border-slate-600 px-3 py-1 text-xs text-slate-200"
                  >
                    Annulla
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-md bg-indigo-600 hover:bg-indigo-500 px-3 py-1 text-xs font-medium text-white disabled:opacity-50"
                  >
                    {loading ? "Salvataggio..." : "Salva riga"}
                  </button>
                </div>
              </form>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
