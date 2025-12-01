// src/lib/reporting/bs-service.ts
import {
  ReportCell,
  ReportColumn,
  ReportRow,
} from "./reporting-types";
import { fetchReportRows } from "../report-rows-repository";
import { fetchReportFacts } from "../financial-data-repository";

export type BsReportRequest = {
  fiscalYear: number;
  scenarioCode: string;
  versionCode?: string;
  legalEntityCodes?: string[];
  costCenterCodes?: string[];
  divisionCodes?: string[];
  layoutCode: "ANNUAL"; // per ora solo annuale
};

export type BsReportResponse = {
  rows: ReportRow[];
  columns: ReportColumn[];
  data: ReportCell[];
};

export async function getBsReport(
  req: BsReportRequest
): Promise<BsReportResponse> {
  const dbRows = await fetchReportRows({
    reportType: "BS",
    layoutCode: req.layoutCode,
  });

  const rows: ReportRow[] = dbRows.map((r) => ({
    rowCode: r.row_code,
    label: r.label,
    level: r.level,
    isSubtotal: r.is_subtotal,
  }));

  const columns: ReportColumn[] = [{ id: "YTD", label: "Closing" }];

  const facts = await fetchReportFacts({
    fiscalYear: req.fiscalYear,
    scenarioCodes: [req.scenarioCode],
    versionCodes: req.versionCode ? [req.versionCode] : [],
    legalEntityCodes: req.legalEntityCodes,
    costCenterCodes: req.costCenterCodes,
    divisionCodes: req.divisionCodes,
    postingLayers: ["INPUT"],
    documentTypes: ["Original Amount"],
  });

  // TODO: stessa logica P&L per mappare account -> row e aggregare.
  // Per brevità qui puoi copiare/semplificare l'aggregazione di P&L
  // ma usando sempre periodNumber = 12 (closing year).

  // Per ora ritorno vuoto come stub:
  return {
    rows,
    columns,
    data: [],
  };
}
