// src/lib/financial-data-repository.ts
import { supabase } from "@/lib/supabaseClient";

// =======================================================================================
// 1) Tipi e funzioni esistenti per la vista tabellare (GenericTable, paginata)
// =======================================================================================

export type FactFinancialRow = {
  id: string;          // usato dalla GenericTable come key
  fact_id: string;     // opzionale, se vuoi tenerlo separato

  legal_entity_code: string;
  legal_entity_name: string | null;

  account_code: string;
  account_name: string | null;

  cost_center_code: string | null;
  cost_center_name: string | null;

  division_code: string | null;
  division_name: string | null;

  scenario_code: string;
  scenario_name: string | null;

  version_code: string;
  version_name: string | null;

  period_code: string;
  period_name: string | null;

  currency_code: string;
  currency_name: string | null;

  posting_layer: string;
  document_type: string;
  data_source: string | null;

  amount_lc: number;
  amount_gc: number;
  quantity: number | null;

  is_locked: boolean;
  is_manual: boolean;
  comment: string | null;

  created_at: string;
  created_by: string | null;
  updated_at: string | null;
  updated_by: string | null;
};

export type FinancialFactsFilters = {
  scenarioCode?: string;
};

export type FinancialFactsPage = {
  rows: FactFinancialRow[];
  total: number;
  page: number;
  pageSize: number;
};

export async function fetchFinancialFactsPage({
  page = 1,
  pageSize = 1000,
  filters = {},
}: {
  page?: number;
  pageSize?: number;
  filters?: FinancialFactsFilters;
}): Promise<FinancialFactsPage> {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("fact_financial_data_vw")
    .select("*", { count: "exact" });

  if (filters.scenarioCode) {
    query = query.eq("scenario_code", filters.scenarioCode);
  }

  const { data, error, count } = await query.range(from, to);

  if (error) {
    console.error(
      "[fact_financial_data_vw] fetchFinancialFactsPage error:",
      error
    );
    throw new Error(error.message);
  }

  const rows: FactFinancialRow[] = (data ?? []).map((row: any) => ({
    id: row.fact_id,
    fact_id: row.fact_id,

    legal_entity_code: row.legal_entity_code,
    legal_entity_name: row.legal_entity_name,

    account_code: row.account_code,
    account_name: row.account_name,

    cost_center_code: row.cost_center_code,
    cost_center_name: row.cost_center_name,

    division_code: row.division_code,
    division_name: row.division_name,

    scenario_code: row.scenario_code,
    scenario_name: row.scenario_name,

    version_code: row.version_code,
    version_name: row.version_name,

    period_code: row.period_code,
    period_name: row.period_name,

    currency_code: row.currency_code,
    currency_name: row.currency_name,

    posting_layer: row.posting_layer,
    document_type: row.document_type,
    data_source: row.data_source,

    amount_lc: Number(row.amount_lc ?? 0),
    amount_gc: Number(row.amount_gc ?? 0),
    quantity: row.quantity !== null ? Number(row.quantity) : null,

    is_locked: !!row.is_locked,
    is_manual: !!row.is_manual,
    comment: row.comment,

    created_at: row.created_at,
    created_by: row.created_by,
    updated_at: row.updated_at,
    updated_by: row.updated_by,
  }));

  return {
    rows,
    total: count ?? 0,
    page,
    pageSize,
  };
}

// =======================================================================================
// 2) Estensione per il motore di reporting (P&L / BS)
//    - ReportFactRow / ReportFactsFilters
//    - fetchReportFacts: estrae i dati grezzi per i servizi di reporting
// =======================================================================================

export type ReportFactRow = {
  legal_entity_code: string;
  account_code: string;
  cost_center_code: string | null;
  division_code: string | null;
  scenario_code: string;
  version_code: string;
  period_code: string;
  fiscal_year: number;
  period_number_in_year: number; // 1..12, usato per MTD/YTD
  amount_lc: number;
  amount_gc: number;
};

export type ReportFactsFilters = {
  fiscalYear?: number;
  scenarioCodes?: string[];
  versionCodes?: string[];
  legalEntityCodes?: string[];
  costCenterCodes?: string[];
  divisionCodes?: string[];
  postingLayers?: string[];
  documentTypes?: string[];
};

export async function fetchReportFacts(
  filters: ReportFactsFilters
): Promise<ReportFactRow[]> {
  console.log("[fetchReportFacts] filters:", filters);

  let query = supabase
    .from("fact_financial_data_vw")
    .select(
      `
      account_code,
      scenario_code,
      version_code,
      fiscal_year,
      period_number_in_year,
      amount_lc,
      legal_entity_code,
      cost_center_code,
      division_code,
      posting_layer,
      document_type
      `
    );

  query = query.eq("fiscal_year", filters.fiscalYear);

  if (filters.scenarioCodes?.length) {
    query = query.in("scenario_code", filters.scenarioCodes);
  }
  if (filters.versionCodes?.length) {
    query = query.in("version_code", filters.versionCodes);
  }
  if (filters.legalEntityCodes?.length) {
    query = query.in("legal_entity_code", filters.legalEntityCodes);
  }
  if (filters.costCenterCodes?.length) {
    query = query.in("cost_center_code", filters.costCenterCodes);
  }
  if (filters.divisionCodes?.length) {
    query = query.in("division_code", filters.divisionCodes);
  }
  if (filters.postingLayers?.length) {
    query = query.in("posting_layer", filters.postingLayers);
  }
  if (filters.documentTypes?.length) {
    query = query.in("document_type", filters.documentTypes);
  }

  // ---- COSTRUISCO SQL DI DEBUG E LO LOGGO ----
  const sqlLines: string[] = [];

  const esc = (val: string) => `'${val.replace(/'/g, "''")}'`;

  sqlLines.push(
    "select",
    "  account_code,",
    "  scenario_code,",
    "  version_code,",
    "  fiscal_year,",
    "  period_number_in_year,",
    "  amount_lc",
    "from fact_financial_data_vw",
    "where fiscal_year = " + filters.fiscalYear
  );

  if (filters.scenarioCodes?.length) {
    sqlLines.push(
      "  and scenario_code in (" +
        filters.scenarioCodes.map(esc).join(", ") +
        ")"
    );
  }
  if (filters.versionCodes?.length) {
    sqlLines.push(
      "  and version_code in (" +
        filters.versionCodes.map(esc).join(", ") +
        ")"
    );
  }
  if (filters.legalEntityCodes?.length) {
    sqlLines.push(
      "  and legal_entity_code in (" +
        filters.legalEntityCodes.map(esc).join(", ") +
        ")"
    );
  }
  if (filters.costCenterCodes?.length) {
    sqlLines.push(
      "  and cost_center_code in (" +
        filters.costCenterCodes.map(esc).join(", ") +
        ")"
    );
  }
  if (filters.divisionCodes?.length) {
    sqlLines.push(
      "  and division_code in (" +
        filters.divisionCodes.map(esc).join(", ") +
        ")"
    );
  }
  if (filters.postingLayers?.length) {
    sqlLines.push(
      "  and posting_layer in (" +
        filters.postingLayers.map(esc).join(", ") +
        ")"
    );
  }
  if (filters.documentTypes?.length) {
    sqlLines.push(
      "  and document_type in (" +
        filters.documentTypes.map(esc).join(", ") +
        ")"
    );
  }

  console.log(
    "[fetchReportFacts] DEBUG SQL you can run in Supabase SQL editor:\n" +
      sqlLines.join("\n")
  );

  // ---- ESECUZIONE QUERY VERA ----
  const { data, error } = await query;

  if (error) {
    console.error("[fetchReportFacts] error:", error);
    throw new Error(error.message);
  }

  const rows: ReportFactRow[] = (data ?? []).map((row: any) => ({
    account_code: row.account_code,
    scenario_code: row.scenario_code,
    version_code: row.version_code,
    fiscal_year: row.fiscal_year,
    period_number_in_year: row.period_number_in_year,
    amount_lc: Number(row.amount_lc ?? 0),
  }));

  console.log("[fetchReportFacts] rows fetched:", rows.length);

  return rows;
}
