export type AccountHierarchy = {
  id: string;
  code: string;
  name: string;
  description?: string;
  type: "REPORTING" | "GESTIONALE" | "STATUTARIA" | "ALTRO";
  isDefault: boolean;
};

export type AccountHierarchyNodeType = "NODE" | "ACCOUNT";

export type AccountHierarchyNode = {
  nodeId: string;
  hierarchyId: string;
  parentNodeId: string | null;
  order: number;

  // tipo nodo: strutturale o conto
  type: AccountHierarchyNodeType;

  // codice + nome mostrati nell'albero
  code: string;
  name: string;

  // solo per nodi di tipo ACCOUNT (link al piano dei conti)
  accountCode?: string;
};
