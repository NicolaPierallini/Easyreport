// src/lib/report-rows-repository.ts
import { supabase } from "@/lib/supabaseClient";

// Tipo logico del report
export type ReportType = "PNL" | "BS";
export type RowType = "SIMPLE" | "SUBTOTAL" | "FORMULA";

export type DbReportRow = {
  id: string;
  report_type: ReportType;
  layout_code: string; // "ANNUAL" | "MONTHLY" | ecc.
  row_code: string;
  label: string;
  order_index: number;
  level: number;
  is_subtotal: boolean;
  invert_sign: boolean;
  account_hierarchy_id: string | null;
  account_hierarchy_node_id: string | null;
  account_code_filter: string[] | null;
  row_type: RowType;
  formula_expression: string | null;
  created_at?: string;
  updated_at?: string | null;
};

export type ReportRowInput = {
  report_type: ReportType;
  layout_code: string;
  row_code: string;
  label: string;
  order_index: number;
  level: number;
  is_subtotal: boolean;
  invert_sign: boolean;
  account_hierarchy_id: string | null;
  account_hierarchy_node_id: string | null;
  account_code_filter: string[] | null;
  row_type: RowType;
  formula_expression: string | null;
};

type FetchReportRowsParams = {
  reportType: ReportType;
  layoutCode?: string;
};

// ============================================================
//  FETCH
// ============================================================

export async function fetchReportRows(
  params: FetchReportRowsParams
): Promise<DbReportRow[]> {
  const { reportType, layoutCode } = params;

  let query = supabase
    .from("report_rows")
    .select(
      `
      id,
      report_type,
      layout_code,
      row_code,
      label,
      order_index,
      level,
      is_subtotal,
      invert_sign,
      account_hierarchy_id,
      account_hierarchy_node_id,
      account_code_filter,
      row_type,
      formula_expression,
      created_at,
      updated_at
    `
    )
    .eq("report_type", reportType)
    .order("order_index", { ascending: true });

  if (layoutCode) {
    query = query.eq("layout_code", layoutCode);
  }

  const { data, error } = await query;

  if (error) {
    console.error("[report_rows] fetchReportRows error:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw new Error(error.message);
  }

  return (data || []) as DbReportRow[];
}

// ============================================================
//  INSERT
// ============================================================

export async function addReportRow(
  input: ReportRowInput
): Promise<DbReportRow> {
  const payload = {
    report_type: input.report_type,
    layout_code: input.layout_code,
    row_code: input.row_code,
    label: input.label,
    order_index: input.order_index,
    level: input.level,
    is_subtotal: input.is_subtotal,
    invert_sign: input.invert_sign,
    account_hierarchy_id: input.account_hierarchy_id,
    account_hierarchy_node_id: input.account_hierarchy_node_id,
    account_code_filter: input.account_code_filter,
    row_type: input.row_type,
    formula_expression: input.formula_expression,
  };

  const { data, error } = await supabase
    .from("report_rows")
    .insert(payload)
    .select()
    .single();

  if (error) {
    console.error("[report_rows] addReportRow error:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw new Error(error.message);
  }

  return data as DbReportRow;
}

// ============================================================
//  UPDATE
// ============================================================

export async function updateReportRow(
  id: string,
  input: ReportRowInput
): Promise<DbReportRow> {
  const payload = {
    report_type: input.report_type,
    layout_code: input.layout_code,
    row_code: input.row_code,
    label: input.label,
    order_index: input.order_index,
    level: input.level,
    is_subtotal: input.is_subtotal,
    invert_sign: input.invert_sign,
    account_hierarchy_id: input.account_hierarchy_id,
    account_hierarchy_node_id: input.account_hierarchy_node_id,
    account_code_filter: input.account_code_filter,
    row_type: input.row_type,
    formula_expression: input.formula_expression,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("report_rows")
    .update(payload)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("[report_rows] updateReportRow error:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw new Error(error.message);
  }

  return data as DbReportRow;
}

// ============================================================
//  DELETE
// ============================================================

export async function deleteReportRow(id: string): Promise<void> {
  const { error } = await supabase
    .from("report_rows")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("[report_rows] deleteReportRow error:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw new Error(error.message);
  }
}
