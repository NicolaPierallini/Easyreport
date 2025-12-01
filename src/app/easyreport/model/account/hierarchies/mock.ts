import { AccountHierarchy, AccountHierarchyNode } from "./types";

export const MOCK_ACCOUNT_HIERARCHIES: AccountHierarchy[] = [
  {
    id: "H1",
    code: "IFRS",
    name: "Gerarchia IFRS",
    description: "Struttura riclassificata per reporting IFRS",
    type: "REPORTING",
    isDefault: true,
  },
  {
    id: "H2",
    code: "GEST",
    name: "Gerarchia Gestionale",
    description: "Vista gestionale per analisi interne",
    type: "GESTIONALE",
    isDefault: false,
  },
];

export const MOCK_ACCOUNT_HIERARCHY_NODES: AccountHierarchyNode[] = [
  // IFRS – nodi strutturali
  {
    nodeId: "H1-N1",
    hierarchyId: "H1",
    parentNodeId: null,
    order: 1,
    type: "NODE",
    code: "RICAV",
    name: "Ricavi",
  },
  {
    nodeId: "H1-N2",
    hierarchyId: "H1",
    parentNodeId: null,
    order: 2,
    type: "NODE",
    code: "COSTI",
    name: "Costi operativi",
  },
  // IFRS – nodi conto (esempio)
  {
    nodeId: "H1-N3",
    hierarchyId: "H1",
    parentNodeId: "H1-N1",
    order: 1,
    type: "ACCOUNT",
    code: "400000",
    name: "Ricavi vendite",
    accountCode: "400000",
  },
  {
    nodeId: "H1-N4",
    hierarchyId: "H1",
    parentNodeId: "H1-N2",
    order: 1,
    type: "ACCOUNT",
    code: "700000",
    name: "Costi del venduto",
    accountCode: "700000",
  },

  // Gestionale – un esempio minimale
  {
    nodeId: "H2-N1",
    hierarchyId: "H2",
    parentNodeId: null,
    order: 1,
    type: "NODE",
    code: "MARGINE",
    name: "Margine operativo",
  },
  {
    nodeId: "H2-N2",
    hierarchyId: "H2",
    parentNodeId: "H2-N1",
    order: 1,
    type: "ACCOUNT",
    code: "400000",
    name: "Ricavi vendite",
    accountCode: "400000",
  },
];
