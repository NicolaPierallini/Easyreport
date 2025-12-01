import { supabase } from "./supabaseClient";

/**
 * Repository per la dimensione DIVISION
 *
 * Tabelle:
 *  - dimension_hierarchies:
 *      id, name, description, is_default, created_at, updated_at, dimension_type
 *
 *  - dimension_hierarchy_nodes:
 *      node_id, hierarchy_id, parent_node_id, order, node_type,
 *      code, name, account_code, created_at, updated_at
 */

const DIMENSION_TYPE = "DIVISION";

const HIERARCHY_TABLE = "dimension_hierarchies";
const NODE_TABLE = "dimension_hierarchy_nodes";

function mapHierarchyRow(row: any) {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? null,
    isDefault: row.is_default ?? false,
  };
}

function mapNodeRow(row: any) {
  return {
    nodeId: row.node_id,
    hierarchyId: row.hierarchy_id,
    parentNodeId: row.parent_node_id,
    type: row.node_type,
    code: row.code,
    name: row.name,
    order: row.order,
    accountCode: row.account_code ?? null,
  };
}

function logSupabaseError(context: string, error: any) {
  console.error(context + " (RAW):", error);
  console.error(context + " (parsed):", {
    message: (error as any)?.message,
    details: (error as any)?.details,
    hint: (error as any)?.hint,
    code: (error as any)?.code,
  });
}

// =========================
// FETCH GERARCHIE DIVISION
// =========================

export async function fetchDivisionHierarchies() {
  const { data, error } = await supabase
    .from(HIERARCHY_TABLE)
    .select("*")
    .eq("dimension_type", DIMENSION_TYPE)
    .order("name", { ascending: true });

  if (error) {
    logSupabaseError("Errore fetchDivisionHierarchies", error);
    throw error;
  }

  return (data ?? []).map(mapHierarchyRow);
}

// =========================
// FETCH NODI DIVISION
// =========================

export async function fetchAllDivisionHierarchyNodes() {
  const { data, error } = await supabase
    .from(NODE_TABLE)
    .select("*")
    .order("order", { ascending: true });

  if (error) {
    logSupabaseError("Errore fetchAllDivisionHierarchyNodes", error);
    throw error;
  }

  return (data ?? []).map(mapNodeRow);
}

// =========================
// CREA GERARCHIA DIVISION
// =========================

export async function createDivisionHierarchy(
  name: string,
  description: string | null,
  setAsDefault: boolean = false
) {
  const { data, error } = await supabase
    .from(HIERARCHY_TABLE)
    .insert([
      {
        name,
        description,
        is_default: setAsDefault,
        dimension_type: DIMENSION_TYPE,
      },
    ])
    .select("*")
    .single();

  if (error) {
    logSupabaseError("Errore createDivisionHierarchy", error);
    throw error;
  }

  return mapHierarchyRow(data);
}

// =========================
// SOSTITUISCI NODI GERARCHIA DIVISION
// =========================

export async function replaceDivisionHierarchyNodes(
  hierarchyId: string,
  nodes: any[]
) {
  // 1) cancella nodi esistenti per quella gerarchia
  const { error: delError } = await supabase
    .from(NODE_TABLE)
    .delete()
    .eq("hierarchy_id", hierarchyId);

  if (delError) {
    logSupabaseError("Errore delete division nodes", delError);
    throw delError;
  }

  if (nodes.length === 0) return;

  // 2) inserisci nuovi nodi
  const rows = nodes.map((n: any) => ({
    node_id: n.nodeId,
    hierarchy_id: hierarchyId,
    parent_node_id: n.parentNodeId,
    order: n.order,
    node_type: n.type,
    code: n.code,
    name: n.name,
    account_code: n.accountCode ?? null,
  }));

  const { error: insError } = await supabase.from(NODE_TABLE).insert(rows);

  if (insError) {
    logSupabaseError("Errore insert division nodes", insError);
    throw insError;
  }
}

// =========================
// CANCELLA GERARCHIA DIVISION
// =========================

export async function deleteDivisionHierarchy(hierarchyId: string) {
  // 1) nodi
  const { error: delNodesError } = await supabase
    .from(NODE_TABLE)
    .delete()
    .eq("hierarchy_id", hierarchyId);

  if (delNodesError) {
    logSupabaseError("Errore delete division nodes", delNodesError);
    throw delNodesError;
  }

  // 2) gerarchia
  const { error: delHierError } = await supabase
    .from(HIERARCHY_TABLE)
    .delete()
    .eq("id", hierarchyId)
    .eq("dimension_type", DIMENSION_TYPE);

  if (delHierError) {
    logSupabaseError("Errore deleteDivisionHierarchy", delHierError);
    throw delHierError;
  }
}
