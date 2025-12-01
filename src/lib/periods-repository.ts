// src/lib/periods-repository.ts

import { supabase } from "@/lib/supabaseClient";

export type PeriodGrain = "YEAR" | "QUARTER" | "MONTH" | "DAY";

export interface DbPeriod {
  id: string;
  code: string;
  name: string;
  description?: string | null;

  is_active: boolean;

  fiscal_year: number;
  calendar_year?: number | null;
  start_date: string; // ISO date (YYYY-MM-DD)
  end_date: string;   // ISO date (YYYY-MM-DD)
  day_count?: number | null;

  grain: PeriodGrain;
  period_number_in_year?: number | null;

  level_order: number; // 1=Year, 2=Quarter, 3=Month, 4=Day
  is_leaf: boolean;

  parent_id?: string | null;
  root_year_id?: string | null;
  hierarchy_path?: string | null;
  sort_order?: number | null;

  calendar_type?: string | null;          // es. "CALENDAR", "FISCAL_4_4_5"
  granularity_profile_code?: string | null;

  is_open_for_data_entry: boolean;
  is_open_for_adjustments: boolean;
  is_locked_structure: boolean;

  generated_by?: string | null;           // "USER" | "SYSTEM" | "IMPORT"
  generation_params_json?: unknown;       // JSON con parametri di generazione

  created_at?: string;
  updated_at?: string;
}

export interface AddPeriodInput {
  code: string;
  name: string;
  description?: string;

  fiscal_year: number;
  calendar_year?: number;
  start_date: string;
  end_date: string;
  grain: PeriodGrain;
  period_number_in_year?: number;

  level_order?: number;
  is_leaf?: boolean;

  parent_id?: string | null;
  root_year_id?: string | null;
  hierarchy_path?: string | null;
  sort_order?: number | null;

  calendar_type?: string;
  granularity_profile_code?: string;

  is_active?: boolean;
  is_open_for_data_entry?: boolean;
  is_open_for_adjustments?: boolean;
  is_locked_structure?: boolean;

  generated_by?: string;
  generation_params_json?: unknown;
}

export interface EditPeriodInput extends Partial<AddPeriodInput> {
  id: string;
}

const TABLE_NAME = "dim_period"; // <-- cambia qui se la tabella ha un altro nome

// helper per pulire undefined (Supabase non gradisce "undefined" nei payload)
function cleanPayload<T extends Record<string, any>>(obj: T): T {
  const out: any = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

/**
 * Legge tutti i periodi dalla tabella dim_period.
 * Ordinamento standard: FY, level_order, sort_order, start_date, code.
 */
export async function fetchPeriods(): Promise<DbPeriod[]> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select("*")
    .order("fiscal_year", { ascending: true })
    .order("level_order", { ascending: true })
    .order("sort_order", { ascending: true, nullsFirst: true })
    .order("start_date", { ascending: true })
    .order("code", { ascending: true });

  if (error) {
    console.error("[dim_period] fetchPeriods error:", error);
    throw new Error(error.message);
  }

  return (data ?? []) as DbPeriod[];
}

/**
 * Inserisce un nuovo periodo.
 */
export async function addPeriod(input: AddPeriodInput): Promise<DbPeriod> {
  const payload = cleanPayload({
    code: input.code,
    name: input.name,
    description: input.description ?? null,

    fiscal_year: input.fiscal_year,
    calendar_year: input.calendar_year ?? input.fiscal_year,
    start_date: input.start_date,
    end_date: input.end_date,
    grain: input.grain,
    period_number_in_year: input.period_number_in_year ?? null,

    level_order: input.level_order ?? 1,
    is_leaf: input.is_leaf ?? true,

    parent_id: input.parent_id ?? null,
    root_year_id: input.root_year_id ?? null,
    hierarchy_path: input.hierarchy_path ?? null,
    sort_order: input.sort_order ?? null,

    calendar_type: input.calendar_type ?? null,
    granularity_profile_code: input.granularity_profile_code ?? null,

    is_active: input.is_active ?? true,
    is_open_for_data_entry: input.is_open_for_data_entry ?? true,
    is_open_for_adjustments: input.is_open_for_adjustments ?? true,
    is_locked_structure: input.is_locked_structure ?? false,

    generated_by: input.generated_by ?? "USER",
    generation_params_json: input.generation_params_json ?? null,
  });

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    console.error("[dim_period] addPeriod error:", error);
    throw new Error(error.message);
  }

  return data as DbPeriod;
}

/**
 * Aggiorna un periodo esistente.
 */
export async function editPeriod(input: EditPeriodInput): Promise<DbPeriod> {
  const { id, ...rest } = input;

  const payload = cleanPayload({
    ...rest,
    // normalizzo eventuali campi opzionali a null se esplicitamente passati come undefined
    description: rest.description ?? undefined,
    calendar_year: rest.calendar_year ?? undefined,
    period_number_in_year: rest.period_number_in_year ?? undefined,
    parent_id: rest.parent_id ?? undefined,
    root_year_id: rest.root_year_id ?? undefined,
    hierarchy_path: rest.hierarchy_path ?? undefined,
    sort_order: rest.sort_order ?? undefined,
    calendar_type: rest.calendar_type ?? undefined,
    granularity_profile_code: rest.granularity_profile_code ?? undefined,
    generated_by: rest.generated_by ?? undefined,
    generation_params_json: rest.generation_params_json ?? undefined,
  });

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error("[dim_period] editPeriod error:", error);
    throw new Error(error.message);
  }

  return data as DbPeriod;
}

/**
 * Elimina un periodo per id.
 */
export async function deletePeriod(id: string): Promise<void> {
  const { error } = await supabase.from(TABLE_NAME).delete().eq("id", id);

  if (error) {
    console.error("[dim_period] deletePeriod error:", error);
    throw new Error(error.message);
  }
}
