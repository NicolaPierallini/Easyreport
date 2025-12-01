// src/lib/reporting/pnl-service.ts

import {
  PnlReportRequest,
  PnlReportResponse,
  ReportCell,
  ReportColumn,
  ReportRow,
} from "./reporting-types";
import {
  fetchReportRows,
  DbReportRow,
} from "../report-rows-repository";
import {
  fetchReportFacts,
  ReportFactRow,
} from "../financial-data-repository";
import {
  fetchHierarchyNodesForHierarchy,
  DbHierarchyNode,
} from "../hierarchies-repository";

// Utility: chiave per aggregazione per riga
type ScenarioBucketKey = string;

function makeScenarioBucketKey(
  scenarioCode: string,
  versionCode: string | undefined
): ScenarioBucketKey {
  return `${scenarioCode}::${versionCode ?? "DEFAULT"}`;
}

type AggKey = string;
function makeAggKey(
  rowCode: string,
  bucket: ScenarioBucketKey,
  periodNumber: number
): AggKey {
  return `${rowCode}::${bucket}::${periodNumber}`;
}

function applySubtotals(
  dbRows: DbReportRow[],
  finalMap: Map<AggKey, number>,
  scenarioActualBucket: ScenarioBucketKey,
  scenarioBudgetBucket: ScenarioBucketKey | null
) {
  const buckets = [scenarioActualBucket, scenarioBudgetBucket].filter(
    Boolean
  ) as ScenarioBucketKey[];

  // Pre-calcolo mappa rowCode -> lista righe figlie (non-subtotali)
  const childrenByRowCode = new Map<string, string[]>();

  for (let i = 0; i < dbRows.length; i++) {
    const row = dbRows[i];
    if (!row.is_subtotal) continue;

    const childCodes = getChildRowCodesForSubtotal(dbRows, i);
    childrenByRowCode.set(row.row_code, childCodes);
  }

  for (const row of dbRows) {
    if (!row.is_subtotal) continue;

    const rowCode = row.row_code;
    const childRowCodes = childrenByRowCode.get(rowCode) ?? [];

    if (!childRowCodes.length) {
      continue;
    }

    for (const bucket of buckets) {
      for (let p = 1; p <= 12; p++) {
        const keySubtotal = makeAggKey(rowCode, bucket, p);

        let sum = 0;
        for (const childCode of childRowCodes) {
          const keyChild = makeAggKey(childCode, bucket, p);
          sum += finalMap.get(keyChild) ?? 0;
        }

        // sovrascrivo il valore eventuale precedente (di default 0)
        finalMap.set(keySubtotal, sum);
      }
    }
  }
}

/**
 * Dato l'indice di una riga subtotal in dbRows (ordinati per order_index),
 * restituisce la lista dei row_code delle righe "figlie" da sommare:
 * tutte le righe successive con level > level_subtotal,
 * fino alla successiva riga con level <= level_subtotal.
 *
 * NB: sommiamo solo le righe non-subtotal (is_subtotal=false),
 * così evitiamo doppi conteggi.
 */
function getChildRowCodesForSubtotal(
  dbRows: DbReportRow[],
  subtotalIndex: number
): string[] {
  const subtotalRow = dbRows[subtotalIndex];
  const baseLevel = subtotalRow.level;
  const result: string[] = [];

  for (let j = subtotalIndex + 1; j < dbRows.length; j++) {
    const r = dbRows[j];

    if (r.level <= baseLevel) {
      // fine del blocco di righe figli
      break;
    }

    if (!r.is_subtotal) {
      result.push(r.row_code);
    }
  }

  return result;
}


export async function getPnlReport(
  request: PnlReportRequest
): Promise<PnlReportResponse> {
  console.log("[P&L] getPnlReport request:", request);

  // 1) Carico righe P&L dal metadato
  const dbRows = await fetchReportRows({
    reportType: "PNL",
    layoutCode: request.layoutCode,
  });

  console.log("[P&L] layout rows loaded:", dbRows.length);
  if (dbRows.length > 0) {
    console.log("[P&L] first layout rows sample:", dbRows.slice(0, 5));
  }

  const rows: ReportRow[] = dbRows.map((r) => ({
    rowCode: r.row_code,
    label: r.label,
    level: r.level,
    isSubtotal: r.is_subtotal,
  }));

  // 2) Definisco le colonne in base al layout richiesto
  const columns: ReportColumn[] = buildPnlColumns(request);

  // 3) Carico i fatti base
  const scenarioCodes: string[] = [request.scenarioActualCode];
  if (request.scenarioBudgetCode) {
    scenarioCodes.push(request.scenarioBudgetCode);
  }

  const versionCodes: string[] = [
    request.versionActualCode,
    request.versionBudgetCode,
  ].filter(Boolean) as string[];

  console.log("[P&L] calling fetchReportFacts with:", {
    fiscalYear: request.fiscalYear,
    scenarioCodes,
    versionCodes,
    legalEntityCodes: request.legalEntityCodes,
    costCenterCodes: request.costCenterCodes,
    divisionCodes: request.divisionCodes,
  });

  const facts: ReportFactRow[] = await fetchReportFacts({
    fiscalYear: request.fiscalYear,
    scenarioCodes,
    versionCodes: versionCodes.length ? versionCodes : undefined,
    legalEntityCodes: request.legalEntityCodes,
    costCenterCodes: request.costCenterCodes,
    divisionCodes: request.divisionCodes,
    postingLayers: ["INPUT"],
    documentTypes: ["Original Amount"],
  });

  console.log("[P&L] facts fetched:", facts.length);
  if (facts.length > 0) {
    console.log("[P&L] first facts sample:", facts.slice(0, 5));
  }

  // 4) Costruisco mapping account_code -> row_code usando:
  //    - gerarchie (account_hierarchy_id + account_hierarchy_node_id)
  //    - account_code_filter
  const rowMap = await buildAccountToRowMap(dbRows);

  console.log("[P&L] rowMap size (distinct account_code mapped):", rowMap.size);
  if (rowMap.size > 0) {
    console.log(
      "[P&L] rowMap sample (first 30 entries):",
      Array.from(rowMap.entries()).slice(0, 30)
    );
  }

  // 5) Aggregazione YTD per:
  //   - row (via mapping account -> row)
  //   - scenario/version (Actual/Budget)
  //   - periodo (per layout mensile)
  const ytdMap = new Map<AggKey, number>();

  const scenarioActualBucket = makeScenarioBucketKey(
    request.scenarioActualCode,
    request.versionActualCode
  );
  const scenarioBudgetBucket = request.scenarioBudgetCode
    ? makeScenarioBucketKey(
        request.scenarioBudgetCode,
        request.versionBudgetCode
      )
    : null;

  for (const f of facts) {
    const rowCode = rowMap.get(f.account_code);
    if (!rowCode) continue; // account non mappato in nessuna riga

    const bucket = makeScenarioBucketKey(f.scenario_code, f.version_code);
    const periodNumber = f.period_number_in_year;

    const key = makeAggKey(rowCode, bucket, periodNumber);
    const prev = ytdMap.get(key) ?? 0;
    ytdMap.set(key, prev + f.amount_lc); // YTD in valuta locale
  }

  console.log("[P&L] ytdMap size (row x scenario/version x period):", ytdMap.size);

  // 6) YTD -> MTD (se richiesto) + applico invert_sign
  const finalMap = new Map<AggKey, number>();

  for (const row of dbRows) {
    const rowCode = row.row_code;

    const buckets = [scenarioActualBucket, scenarioBudgetBucket].filter(
      Boolean
    ) as ScenarioBucketKey[];

    for (const bucket of buckets) {
      let prevYtd = 0;

      // per semplicità assumo 12 periodi numerati 1..12
      for (let p = 1; p <= 12; p++) {
        const keyYtd = makeAggKey(rowCode, bucket, p);
        const ytd = ytdMap.get(keyYtd) ?? 0;

        let value = ytd;
        if (request.timeViewMode === "MTD") {
          value = ytd - prevYtd;
          prevYtd = ytd;
        }

        if (row.invert_sign) {
          value = -value;
        }

        finalMap.set(keyYtd, value);
      }
    }
  }

  console.log("[P&L] finalMap size:", finalMap.size);

  // 6bis) Applico i subtotali: le righe is_subtotal = true
  applySubtotals(
    dbRows,
    finalMap,
    scenarioActualBucket,
    scenarioBudgetBucket
  );

  console.log("[P&L] finalMap size after subtotals:", finalMap.size);


  // 7) Trasformo in celle secondo le colonne
  const data: ReportCell[] = [];

  const periods =
    request.layoutCode === "MONTHLY"
      ? Array.from({ length: 12 }, (_, i) => ({
          number: i + 1,
          label: `M${i + 1}`,
        }))
      : undefined;

  for (const row of rows) {
    if (request.layoutCode === "ANNUAL") {
      // Annuale: uso il periodo 12 come "totale anno"
      const periodNumber = 12;

      for (const col of columns) {
        const value = calculateCellValueAnnual({
          col,
          rowCode: row.rowCode,
          periodNumber,
          scenarioActualBucket,
          scenarioBudgetBucket,
          finalMap,
        });
        data.push({
          rowCode: row.rowCode,
          columnId: col.id,
          periodNumber: undefined,
          value,
        });
      }
    } else {
      // Mensile: una cella per riga x colonna x mese
      for (const period of periods!) {
        for (const col of columns) {
          const value = calculateCellValueMonthly({
            col,
            rowCode: row.rowCode,
            periodNumber: period.number,
            scenarioActualBucket,
            scenarioBudgetBucket,
            finalMap,
          });

          data.push({
            rowCode: row.rowCode,
            columnId: col.id,
            periodNumber: period.number,
            value,
          });
        }
      }
    }
  }

  console.log("[P&L] cells generated:", data.length);

  return {
    rows,
    columns,
    periods,
    data,
  };
}

// ============================================================
//  Mapping account -> row via gerarchia + account_code_filter
// ============================================================

async function buildAccountToRowMap(
  dbRows: DbReportRow[]
): Promise<Map<string, string>> {
  const map = new Map<string, string>(); // account_code -> row_code

  // 1) Mapping via lista di account (account_code_filter)
  for (const r of dbRows) {
    if (r.account_code_filter?.length) {
      for (const acc of r.account_code_filter) {
        map.set(acc, r.row_code);
      }
    }
  }

  // 2) Mapping via gerarchie (account_hierarchy_id + account_hierarchy_node_id)
  //    Raggruppo le righe per hierarchy_id
  const rowsByHierarchy = new Map<string, DbReportRow[]>();

  for (const r of dbRows) {
    if (r.account_hierarchy_id && r.account_hierarchy_node_id) {
      const list = rowsByHierarchy.get(r.account_hierarchy_id) ?? [];
      list.push(r);
      rowsByHierarchy.set(r.account_hierarchy_id, list);
    }
  }

  for (const [hierarchyId, rowsForHierarchy] of rowsByHierarchy.entries()) {
    const nodes = await fetchHierarchyNodesForHierarchy(hierarchyId);
    const accountCodesByNode = buildAccountCodesByNode(nodes);

    console.log("[P&L] hierarchy loaded for mapping:", {
      hierarchyId,
      rowsForHierarchy: rowsForHierarchy.map((r) => ({
        row_code: r.row_code,
        node: r.account_hierarchy_node_id,
      })),
    });

    for (const r of rowsForHierarchy) {
      const nodeId = r.account_hierarchy_node_id!;
      const accountCodes = accountCodesByNode.get(nodeId);
      if (!accountCodes || !accountCodes.length) {
        console.warn(
          "[P&L] no accountCodes found for node in hierarchy mapping",
          { hierarchyId, nodeId }
        );
        continue;
      }

      console.log("[P&L] mapping node -> accounts -> row:", {
        hierarchyId,
        nodeId,
        rowCode: r.row_code,
        accountCodesCount: accountCodes.length,
        sampleAccounts: accountCodes.slice(0, 20),
      });

      for (const acc of accountCodes) {
        map.set(acc, r.row_code);
      }
    }
  }

  return map;
}

/**
 * Costruisce una mappa node_id -> lista account_code discendenti (foglie).
 */
function buildAccountCodesByNode(
  nodes: DbHierarchyNode[]
): Map<string, string[]> {
  const childrenByParent = new Map<string, DbHierarchyNode[]>();
  const nodeById = new Map<string, DbHierarchyNode>();

  for (const n of nodes) {
    nodeById.set(n.node_id, n);
    const parentId = n.parent_node_id ?? "__ROOT__";
    const list = childrenByParent.get(parentId) ?? [];
    list.push(n);
    childrenByParent.set(parentId, list);
  }

  const cache = new Map<string, string[]>();

  function collectAccounts(nodeId: string): string[] {
    if (cache.has(nodeId)) {
      return cache.get(nodeId)!;
    }

    const node = nodeById.get(nodeId);
    if (!node) {
      cache.set(nodeId, []);
      return [];
    }

    const directChildren = childrenByParent.get(nodeId) ?? [];
    const result: string[] = [];

    // se il nodo stesso è una foglia di tipo ACCOUNT con account_code
    if (node.node_type === "ACCOUNT" && node.account_code) {
      result.push(node.account_code);
    }

    // percorro i figli
    for (const child of directChildren) {
      if (child.node_type === "ACCOUNT" && child.account_code) {
        result.push(child.account_code);
      } else {
        const sub = collectAccounts(child.node_id);
        result.push(...sub);
      }
    }

    const unique = Array.from(new Set(result));
    cache.set(nodeId, unique);
    return unique;
  }

  // Precalcolo per tutti i nodi
  for (const n of nodes) {
    collectAccounts(n.node_id);
  }

  return cache;
}

// ============================================================
//  Costruzione colonne P&L
// ============================================================

function buildPnlColumns(req: PnlReportRequest): ReportColumn[] {
  if (req.layoutCode === "ANNUAL") {
    const cols: ReportColumn[] = [{ id: "ACT", label: "Actual" }];
    if (req.scenarioBudgetCode) {
      cols.push({ id: "BUD", label: "Budget" });
      cols.push({ id: "VAR_ABS", label: "Var Abs", isVariance: true });
      cols.push({
        id: "VAR_PCT",
        label: "Var %",
        isVariance: true,
        isPercent: true,
      });
    }
    return cols;
  } else {
    // Mensile: per ora una sola misura ACT (eventualmente ACT vs BUD in seguito)
    return [{ id: "ACT", label: "Actual" }];
  }
}

// ============================================================
//  Helpers per calcolo celle
// ============================================================

type CellCalcArgs = {
  col: ReportColumn;
  rowCode: string;
  periodNumber: number;
  scenarioActualBucket: ScenarioBucketKey;
  scenarioBudgetBucket: ScenarioBucketKey | null;
  finalMap: Map<string, number>;
};

function calculateCellValueAnnual(args: CellCalcArgs): number | null {
  const {
    col,
    rowCode,
    periodNumber,
    scenarioActualBucket,
    scenarioBudgetBucket,
    finalMap,
  } = args;

  const keyAct = makeAggKey(rowCode, scenarioActualBucket, periodNumber);
  const act = finalMap.get(keyAct) ?? 0;

  if (col.id === "ACT") return act;

  if (!scenarioBudgetBucket) return null;

  const keyBud = makeAggKey(rowCode, scenarioBudgetBucket, periodNumber);
  const bud = finalMap.get(keyBud) ?? 0;

  if (col.id === "BUD") return bud;
  if (col.id === "VAR_ABS") return act - bud;
  if (col.id === "VAR_PCT") {
    if (bud === 0) return null;
    return (act - bud) / bud;
  }

  return null;
}

function calculateCellValueMonthly(args: CellCalcArgs): number | null {
  const {
    col,
    rowCode,
    periodNumber,
    scenarioActualBucket,
    finalMap,
  } = args;

  if (col.id === "ACT") {
    const keyAct = makeAggKey(rowCode, scenarioActualBucket, periodNumber);
    return finalMap.get(keyAct) ?? 0;
  }

  // altre colonne (BUD, VAR, ecc.) si possono aggiungere in futuro
  return null;
}
