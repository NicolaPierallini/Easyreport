// src/lib/accounts-repository.ts
import { supabase } from "./supabaseClient";

export type DbAccount = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  account_type: "BS" | "PL" | "STATISTICAL" | "OFF_BALANCE";
  normal_sign: "DEBIT" | "CREDIT";
  report_group: string | null;
  is_posting: boolean;
  is_calculated: boolean;
  is_active: boolean;
  sort_order: number | null;
  created_at: string;
  updated_at: string;
};

// DTO per creazione / update (puoi raffinarlo)
export type UpsertAccountInput = {
  code: string;
  name: string;
  description?: string | null;
  parent_id?: string | null;
  account_type: DbAccount["account_type"];
  normal_sign: DbAccount["normal_sign"];
  report_group?: string | null;
  is_posting: boolean;
  is_calculated?: boolean;
  is_active?: boolean;
  sort_order?: number | null;
};

export async function fetchAccounts(): Promise<DbAccount[]> {
  const { data, error } = await supabase
    .from("chart_of_accounts")
    .select("*")
    .order("code", { ascending: true });

  if (error) {
    console.error("Errore fetchAccounts:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
      code: (error as any).code,
    });
    throw error;
  }

  return (data ?? []) as DbAccount[];
}

export async function createAccount(input: UpsertAccountInput): Promise<DbAccount> {
  const { data, error } = await supabase
    .from("chart_of_accounts")
    .insert({
      ...input,
      description: input.description ?? null,
      report_group: input.report_group ?? null,
      is_calculated: input.is_calculated ?? false,
      is_active: input.is_active ?? true,
      sort_order: input.sort_order ?? null,
    })
    .select("*")
    .single();

  if (error) {
    console.error("Errore createAccount:", error);
    throw error;
  }

  return data as DbAccount;
}

export async function updateAccount(
  id: string,
  changes: Partial<UpsertAccountInput>
): Promise<DbAccount> {
  const { data, error } = await supabase
    .from("chart_of_accounts")
    .update(changes)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error("Errore updateAccount:", error);
    throw error;
  }

  return data as DbAccount;
}

export async function deleteAccount(id: string): Promise<void> {
  const { error } = await supabase
    .from("chart_of_accounts")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Errore deleteAccount:", error);
    throw error;
  }
}
