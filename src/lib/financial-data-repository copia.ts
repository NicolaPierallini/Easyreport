// src/lib/financial-data-repository.ts
import { supabase } from "@/lib/supabaseClient"; 
// ⬆️ usa LO STESSO import che usi in periods-repository.ts per il client Supabase

export type FactFinancialRow = {
  id: string;

  legal_entity_id: string;
  account_id: string;
  cost_center_id: string | null;
  division_id: string | null;
  scenario_id: string;
  version_id: string;
  period_id: string;
  currency_id: string;

  posting_layer: string;
  document_type: string;
  data_source: string | null;
  rule_id: string | null;

  amount_lc: number;
  amount_gc: number;
  quantity: number | null;

  is_locked: boolean;
  is_manual: boolean;
  comment: string | null;

  legal_entity_name?: string;
  legal_entity_code?: string;

  account_code?: string;
  account_name?: string;

  cost_center_code?: string;
  cost_center_name?: string;

  division_code?: string;
  division_name?: string;

  scenario_code?: string;
  scenario_name?: string;

  version_code?: string;
  version_name?: string;

  period_code?: string;
  period_name?: string;

  currency_code?: string;
  currency_name?: string;
};

export type FinancialFactsFilters = {
  scenarioId?: string;
  versionId?: string;
  periodId?: string;
  legalEntityId?: string;
};

export type FinancialFactsPage = {
  rows: FactFinancialRow[];
  total: number;
  page: number;
  pageSize: number;
};

export async function fetchFinancialFactsPage({
  page = 1,
  pageSize = 50,
  filters = {},
}: {
  page?: number;
  pageSize?: number;
  filters?: FinancialFactsFilters;
}): Promise<FinancialFactsPage> {
  let query = supabase
    .from("fact_financial_data")
    .select(
      `
      id,
      legal_entity_id,
      account_id,
      cost_center_id,
      division_id,
      scenario_id,
      version_id,
      period_id,
      currency_id,
      posting_layer,
      document_type,
      data_source,
      rule_id,
      amount_lc,
      amount_gc,
      quantity,
      is_locked,
      is_manual,
      comment,
      legal_entities:legal_entity_id ( id, code, name ),
      chart_of_accounts:account_id ( id, code, name ),
      cost_centers:cost_center_id ( id, code, name ),
      divisions:division_id ( id, code, name ),
      scenario_dimension:scenario_id ( id, code, name ),
      version_dimension:version_id ( id, code, name ),
      dim_period:period_id ( id, code, name ),
      currency_dimension:currency_id ( id, code, name )
    `,
      { count: "exact" }
    );

  if (filters.scenarioId) {
    query = query.eq("scenario_id", filters.scenarioId);
  }
  if (filters.versionId) {
    query = query.eq("version_id", filters.versionId);
  }
  if (filters.periodId) {
    query = query.eq("period_id", filters.periodId);
  }
  if (filters.legalEntityId) {
    query = query.eq("legal_entity_id", filters.legalEntityId);
  }

  const offset = (page - 1) * pageSize;

  const { data, error, count } = await query
    .order("legal_entity_id", { ascending: true })
    .order("account_id", { ascending: true })
    .range(offset, offset + pageSize - 1);

  if (error) {
    console.error("[fact_financial_data] fetchFinancialFactsPage error:", error);
    throw new Error(error.message);
  }

  const rows: FactFinancialRow[] =
    (data as any[] | null)?.map((row) => ({
      id: row.id,

      legal_entity_id: row.legal_entity_id,
      account_id: row.account_id,
      cost_center_id: row.cost_center_id,
      division_id: row.division_id,
      scenario_id: row.scenario_id,
      version_id: row.version_id,
      period_id: row.period_id,
      currency_id: row.currency_id,

      posting_layer: row.posting_layer,
      document_type: row.document_type,
      data_source: row.data_source,
      rule_id: row.rule_id,

      amount_lc: Number(row.amount_lc ?? 0),
      amount_gc: Number(row.amount_gc ?? 0),
      quantity: row.quantity !== null ? Number(row.quantity) : null,

      is_locked: !!row.is_locked,
      is_manual: !!row.is_manual,
      comment: row.comment,

      legal_entity_name: row.legal_entities?.name ?? undefined,
      legal_entity_code: row.legal_entities?.code ?? undefined,

      account_code: row.chart_of_accounts?.code ?? undefined,
      account_name: row.chart_of_accounts?.name ?? undefined,

      cost_center_code: row.cost_centers?.code ?? undefined,
      cost_center_name: row.cost_centers?.name ?? undefined,

      division_code: row.divisions?.code ?? undefined,
      division_name: row.divisions?.name ?? undefined,

      scenario_code: row.scenario_dimension?.code ?? undefined,
      scenario_name: row.scenario_dimension?.name ?? undefined,

      version_code: row.version_dimension?.code ?? undefined,
      version_name: row.version_dimension?.name ?? undefined,

      period_code: row.dim_period?.code ?? undefined,
      period_name: row.dim_period?.name ?? undefined,

      currency_code: row.currency_dimension?.code ?? undefined,
      currency_name: row.currency_dimension?.name ?? undefined,
    })) ?? [];

  return {
    rows,
    total: count ?? 0,
    page,
    pageSize,
  };
}

export async function upsertFinancialFact(
  payload: Partial<FactFinancialRow> & {
    legal_entity_id: string;
    account_id: string;
    scenario_id: string;
    version_id: string;
    period_id: string;
    currency_id: string;
  }
): Promise<FactFinancialRow> {
  const { data, error } = await supabase
    .from("fact_financial_data")
    .upsert(
      {
        id: payload.id,
        legal_entity_id: payload.legal_entity_id,
        account_id: payload.account_id,
        cost_center_id: payload.cost_center_id ?? null,
        division_id: payload.division_id ?? null,
        scenario_id: payload.scenario_id,
        version_id: payload.version_id,
        period_id: payload.period_id,
        currency_id: payload.currency_id,
        posting_layer: payload.posting_layer ?? "INPUT",
        document_type: payload.document_type ?? "Original Amount",
        data_source: payload.data_source ?? null,
        rule_id: payload.rule_id ?? null,
        amount_lc: payload.amount_lc ?? 0,
        amount_gc: payload.amount_gc ?? 0,
        quantity: payload.quantity ?? null,
        is_locked: payload.is_locked ?? false,
        is_manual: payload.is_manual ?? false,
        comment: payload.comment ?? null,
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (error) {
    console.error("[fact_financial_data] upsertFinancialFact error:", error);
    throw new Error(error.message);
  }

  return data as FactFinancialRow;
}

export async function deleteFinancialFact(id: string): Promise<void> {
  const { error } = await supabase
    .from("fact_financial_data")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("[fact_financial_data] deleteFinancialFact error:", error);
    throw new Error(error.message);
  }
}
