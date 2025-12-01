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

// ============================================================
//  Utility: chiavi di aggregazione
// ============================================================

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

// ============================================================
//  Helper per valutare formule di riga (FORMULA)
//  Sintassi: usa i row_code come identificatori,
//  es: RICAVI - COSTI + EBITDA
// ============================================================

function evaluateRowFormula(
  expression: string,
  rowValues: Map<string, number>
): number {
  if (!expression.trim()) return 0;

  // Sostituisco gli identificatori (row_code) con i valori numerici correnti
  const replaced = expression.replace(/[A-Za-z_][A-Za-z0-9_]*/g, (match) => {
    if (rowValues.has(match)) {
      const v = rowValues.get(match) ?? 0;
      return Number.isFinite(v) ? String(v) : "0";
    }
    // Identificatore sconosciuto -> 0
    return "0";
  });

  // Permetto solo numeri, operatori aritmetici, parentesi e spazi
  if (!/^[0-9+\-*/().\s]+$/.test(replaced)) {
    return 0;
  }

  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function(`return (${replaced});`);
    const result = fn();
    return typeof result === "number" && Number.isFinite(result) ? result : 0;
  } catch {
    return 0;
  }
}

// ============================================================
//  Entry point: getPnlReport
// ============================================================

export async function getPnlReport(
  request: PnlReportRequest
): Promise<PnlReportResponse> {
  // 1) Carico righe P&L dal metadato
  const dbRows = await fetchReportRows({
    reportType: "PNL",
    layoutCode: request.layoutCode,
  });

  // Righe per il front-end (non servono tipo/formula, solo struttura)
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

  // 4) Costruisco mapping account_code -> row_code usando:
  //    - gerarchie (account_hierarchy_id + account_hierarchy_node_id)
  //    - account_code_filter
  const rowMap = await buildAccountToRowMap(dbRows);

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
    // YTD in valuta locale
    ytdMap.set(key, prev + f.amount_lc);
  }

  // 6) YTD -> MTD (se richiesto) + applico invert_sign (base rows)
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

  // 6b) Calcolo SUBTOTAL (guardando le righe PRECEDENTI) e poi FORMULA
const allBuckets = [scenarioActualBucket, scenarioBudgetBucket].filter(
  Boolean
) as ScenarioBucketKey[];

for (const bucket of allBuckets) {
  // per semplicità assumo 12 periodi numerati 1..12
  for (let p = 1; p <= 12; p++) {
    // mappa row_code -> valore corrente (parto dai valori base di finalMap,
    // già calcolati per le righe SIMPLE al punto 6)
    const rowValues = new Map<string, number>();
    for (const r of dbRows) {
      const key = makeAggKey(r.row_code, bucket, p);
      const baseVal = finalMap.get(key) ?? 0;
      rowValues.set(r.row_code, baseVal);
    }

    // 1️⃣ PASSAGGIO: calcolo tutti i SUBTOTAL
    //    regola: somma delle righe PRECEDENTI con level > this.level,
    //    fino a trovare una riga con level <= this.level
    for (let i = 0; i < dbRows.length; i++) {
      const r: any = dbRows[i] as any;
      const rowCode: string = r.row_code;
      const rowType: string =
        r.row_type ?? (r.is_subtotal ? "SUBTOTAL" : "SIMPLE");

      if (rowType !== "SUBTOTAL") continue;

      const baseLevel: number = r.level ?? 0;
      let sum = 0;

      for (let j = i - 1; j >= 0; j--) {
        const child: any = dbRows[j] as any;
        const childLevel: number = child.level ?? 0;

        if (childLevel <= baseLevel) {
          // incontrato un "fratello" o un "genitore" => stop
          break;
        }

        const childCode: string = child.row_code;
        const childVal = rowValues.get(childCode) ?? 0;
        sum += childVal;
      }

      rowValues.set(rowCode, sum);
      const key = makeAggKey(rowCode, bucket, p);
      finalMap.set(key, sum);
    }
  }
}

// 6c) Calcolo/override righe FORMULA direttamente su finalMap
//    usando i valori definitivi delle altre righe (come visti in tabella)
const formulaRows = dbRows.filter((r: any) => {
  const rowType: string = r.row_type ?? (r.is_subtotal ? "SUBTOTAL" : "SIMPLE");
  return rowType === "FORMULA";
});

if (formulaRows.length > 0) {
  const allBucketsForFormula = [
    scenarioActualBucket,
    scenarioBudgetBucket,
  ].filter(Boolean) as ScenarioBucketKey[];

  for (const bucket of allBucketsForFormula) {
    // per semplicità assumo 12 periodi numerati 1..12
    for (let p = 1; p <= 12; p++) {
      for (const r of formulaRows) {
        const rowCode = r.row_code;
        const expr: string | null = r.formula_expression ?? null;

        if (!expr || !expr.trim()) {
          const zero = 0;
          const key = makeAggKey(rowCode, bucket, p);
          finalMap.set(key, zero);
          continue;
        }

        // funzione di lookup che legge i valori DAL finalMap
        const evalWithFinalMap = (expression: string): number => {
          // sostituisco i riferimenti a row_code con i valori da finalMap
          const replaced = expression.replace(
            /[A-Za-z_][A-Za-z0-9_]*/g,
            (match) => {
              const keyRef = makeAggKey(match, bucket, p);
              const v = finalMap.get(keyRef) ?? 0;
              return Number.isFinite(v) ? String(v) : "0";
            }
          );

          // per sicurezza: solo numeri, operatori, parentesi, spazi
          if (!/^[0-9+\-*/().\s]+$/.test(replaced)) {
            return 0;
          }

          try {
            // eslint-disable-next-line no-new-func
            const fn = new Function(`return (${replaced});`);
            const result = fn();
            return typeof result === "number" && Number.isFinite(result)
              ? result
              : 0;
          } catch {
            return 0;
          }
        };

        const value = evalWithFinalMap(expr);
        const key = makeAggKey(rowCode, bucket, p);
        finalMap.set(key, value);
      }

      // opzionale: debug
      // console.log("[DEBUG FORMULA FINAL] p=", p, "bucket=", bucket, {
      //   GROSS_MARGIN: finalMap.get(makeAggKey("GROSS_MARGIN", bucket, p)),
      //   OPEX: finalMap.get(makeAggKey("OPEX", bucket, p)),
      //   UTILE: finalMap.get(makeAggKey("UTILE", bucket, p)),
      // });
    }
  }
}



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
    const nodes: DbHierarchyNode[] =
      await fetchHierarchyNodesForHierarchy(hierarchyId);
    const accountCodesByNode = buildAccountCodesByNode(nodes);

    for (const r of rowsForHierarchy) {
      const nodeId = r.account_hierarchy_node_id!;
      const accounts = accountCodesByNode.get(nodeId) ?? [];

      if (!accounts.length) {
        console.warn(
          "[P&L] no accountCodes found for node in hierarchy mapping",
          { hierarchyId, nodeId }
        );
      }

      for (const acc of accounts) {
        map.set(acc, r.row_code);
      }
    }
  }

  return map;
}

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
    if (cache.has(nodeId)) return cache.get(nodeId)!;

    const node = nodeById.get(nodeId);
    if (!node) {
      cache.set(nodeId, []);
      return [];
    }

    const directChildren = childrenByParent.get(nodeId) ?? [];
    const result: string[] = [];

    // se il nodo stesso è una foglia di tipo ACCOUNT con account_code
    const nodeAny: any = node as any;
    if (nodeAny.node_type === "ACCOUNT" && nodeAny.account_code) {
      result.push(nodeAny.account_code as string);
    }

    // percorro i figli
    for (const child of directChildren) {
      const c: any = child as any;
      if (c.node_type === "ACCOUNT" && c.account_code) {
        result.push(c.account_code as string);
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
