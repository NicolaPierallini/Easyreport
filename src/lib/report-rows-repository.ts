// src/lib/report-rows-repository.ts
import { supabase } from "@/lib/supabaseClient";

// Tipo logico del report
export type ReportType = "PNL" | "BS";
export type RowType = "SIMPLE" | "SUBTOTAL" | "FORMULA";

export type DbReportRow = {
  id: string;
  report_type: ReportType;
  layout_code: string; // 'ANNUAL' | 'MONTHLY'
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

// 🔹 LETTURA
export async function fetchReportRows(params: {
  reportType: ReportType;
  layoutCode: string;
}): Promise<DbReportRow[]> {
  const { data, error } = await supabase
    .from("report_rows")
    .select("*")
    .eq("report_type", params.reportType)
    .eq("layout_code", params.layoutCode)
    .order("order_index", { ascending: true });

  if (error) {
    console.error("[report_rows] fetchReportRows error:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw new Error(error.message);
  }

  return (data ?? []) as DbReportRow[];
}

// 🔹 INPUT PER CREATE/UPDATE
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

// 🔹 CREATE
export async function addReportRow(
  input: ReportRowInput
): Promise<DbReportRow> {
  const { data, error } = await supabase
    .from("report_rows")
    .insert([input])
    .select("*")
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

// 🔹 UPDATE
export async function editReportRow(
  id: string,
  input: Partial<ReportRowInput>
): Promise<DbReportRow> {
  // 🛑 Guardia robusta: mai parlare con il DB se l'id non è valido
  if (!id || id === "undefined" || id === "null") {
    console.error("[report_rows] editReportRow called with invalid id:", id);
    throw new Error(`Invalid id passed to editReportRow: "${id}"`);
  }

  const { data, error } = await supabase
    .from("report_rows")
    .update(input)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error("[report_rows] editReportRow error:", {
      id,
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw new Error(error.message);
  }

  return data as DbReportRow;
}

// 🔹 DELETE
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
