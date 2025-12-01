import { supabase } from "./supabaseClient";
import type {
  AccountHierarchy as LegalEntityHierarchy,
  AccountHierarchyNode,
} from "@/app/easyreport/model/account/hierarchies/types";

const DIMENSION_TYPE = "LEGAL_ENTITY";

const HIERARCHY_TABLE = "dimension_hierarchies";
const NODE_TABLE = "dimension_hierarchy_nodes";

type DbHierarchy = {
  id: string;
  name: string;
  description: string | null;
  is_default: boolean;
  dimension_type: string;
};

type DbNode = {
  node_id: string;
  hierarchy_id: string;
  parent_node_id: string | null;
  order: number;
  node_type: "NODE" | "ACCOUNT";
  code: string;
  name: string;
  account_code: string | null;
};

function logSupabaseError(context: string, error: any) {
  console.error(context + " (RAW):", error);
  console.error(context + " (parsed):", {
    message: error?.message,
    details: (error as any)?.details,
    hint: (error as any)?.hint,
    code: (error as any)?.code,
  });
}

function mapHierarchy(row: DbHierarchy): LegalEntityHierarchy {
  return {
    id: row.id,
    code: row.id,
    name: row.name,
    description: row.description ?? undefined,
    type: DIMENSION_TYPE,
    isDefault: row.is_default,
  };
}

function mapNode(row: DbNode): AccountHierarchyNode {
  return {
    nodeId: row.node_id,
    hierarchyId: row.hierarchy_id,
    parentNodeId: row.parent_node_id,
    order: row.order,
    type: row.node_type,
    code: row.code,
    name: row.name,
    accountCode: row.account_code ?? undefined,
  };
}

// ==================================================
// FETCH GERARCHIE LEGAL ENTITY
// ==================================================
export async function fetchLegalEntityHierarchies(): Promise<
  LegalEntityHierarchy[]
> {
  const { data, error } = await supabase
    .from(HIERARCHY_TABLE)
    .select("*")
    .eq("dimension_type", DIMENSION_TYPE)
    .order("is_default", { ascending: false })
    .order("name", { ascending: true });

  if (error) {
    logSupabaseError("Errore fetchLegalEntityHierarchies", error);
    throw error;
  }

  return (data ?? []).map((row) => mapHierarchy(row as DbHierarchy));
}

// ==================================================
// CREA GERARCHIA LEGAL ENTITY
// ==================================================
export async function createLegalEntityHierarchy(
  name: string,
  description?: string | null,
  setAsDefault: boolean = false
): Promise<LegalEntityHierarchy> {
  const id = `LE_H-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

  const payload: Partial<DbHierarchy> = {
    id,
    name,
    description: description ?? null,
    is_default: setAsDefault,
    dimension_type: DIMENSION_TYPE,
  };

  const { data, error } = await supabase
    .from(HIERARCHY_TABLE)
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    logSupabaseError("Errore createLegalEntityHierarchy", error);
    throw error;
  }

  return mapHierarchy(data as DbHierarchy);
}

// ==================================================
// FETCH NODI LEGAL ENTITY
// ==================================================
export async function fetchAllLegalEntityHierarchyNodes(): Promise<
  AccountHierarchyNode[]
> {
  const { data, error } = await supabase
    .from(NODE_TABLE)
    .select("*")
    .order("order", { ascending: true }); // <-- niente dimension_type, usa 'order'

  if (error) {
    logSupabaseError("Errore fetchAllLegalEntityHierarchyNodes", error);
    throw error;
  }

  return (data ?? []).map((row) => mapNode(row as DbNode));
}

// ==================================================
// SOSTITUISCI NODI GERARCHIA LEGAL ENTITY
// ==================================================
export async function replaceLegalEntityHierarchyNodes(
  hierarchyId: string,
  nodes: AccountHierarchyNode[]
): Promise<void> {
  // 1) cancella nodi esistenti per la gerarchia
  const { error: delError } = await supabase
    .from(NODE_TABLE)
    .delete()
    .eq("hierarchy_id", hierarchyId);

  if (delError) {
    logSupabaseError("Errore delete legal entity nodes", delError);
    throw delError;
  }

  if (nodes.length === 0) return;

  // 2) inserisci nuovi nodi
  const payload = nodes.map((n) => ({
    node_id: n.nodeId,
    hierarchy_id: hierarchyId,
    parent_node_id: n.parentNodeId ?? null,
    order: n.order,
    node_type: n.type,
    code: n.code,
    name: n.name,
    account_code: n.accountCode ?? null, // codice della LE
  }));

  const { error: insError } = await supabase.from(NODE_TABLE).insert(payload);

  if (insError) {
    logSupabaseError("Errore insert legal entity nodes", insError);
    throw insError;
  }
}

// ==================================================
// CANCELLA GERARCHIA LEGAL ENTITY
// ==================================================
export async function deleteLegalEntityHierarchy(
  hierarchyId: string
): Promise<void> {
  // 1) nodi
  const { error: delNodesError } = await supabase
    .from(NODE_TABLE)
    .delete()
    .eq("hierarchy_id", hierarchyId);

  if (delNodesError) {
    logSupabaseError(
      "Errore deleteLegalEntityHierarchy (nodi)",
      delNodesError
    );
    throw delNodesError;
  }

  // 2) gerarchia
  const { error: delHierError } = await supabase
    .from(HIERARCHY_TABLE)
    .delete()
    .eq("id", hierarchyId)
    .eq("dimension_type", DIMENSION_TYPE);

  if (delHierError) {
    logSupabaseError(
      "Errore deleteLegalEntityHierarchy (gerarchia)",
      delHierError
    );
    throw delHierError;
  }
}
