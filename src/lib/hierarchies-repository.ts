// src/lib/hierarchies-repository.ts
import { supabase } from "@/lib/supabaseClient";

export type DbHierarchyNode = {
  node_id: string;
  hierarchy_id: string;
  parent_node_id: string | null;
  order: number;
  node_type: string; // 'ACCOUNT' | 'NODE' (in base al tuo modello)
  code: string;
  name: string;
  account_code: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * Ritorna tutti i nodi per una gerarchia specifica.
 */
export async function fetchHierarchyNodesForHierarchy(
  hierarchyId: string
): Promise<DbHierarchyNode[]> {
  const { data, error } = await supabase
    .from("dimension_hierarchy_nodes")
    .select("*")
    .eq("hierarchy_id", hierarchyId);

  if (error) {
    console.error("[dimension_hierarchy_nodes] fetchHierarchyNodesForHierarchy error:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw new Error(error.message);
  }

  return (data ?? []) as DbHierarchyNode[];
}
