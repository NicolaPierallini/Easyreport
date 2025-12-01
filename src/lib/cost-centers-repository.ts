// src/lib/cost-centers-repository.ts
import { supabase } from "./supabaseClient";

export type DbCostCenter = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
};

export type CostCenterInput = {
  code: string;
  name: string;
  description?: string | null;
  is_active: boolean;
};

export async function fetchCostCenters(): Promise<DbCostCenter[]> {
  const { data, error } = await supabase
    .from("cost_centers")
    .select("*")
    .order("code", { ascending: true });

  if (error) {
    console.error("Errore fetchCostCenters:", error);
    throw error;
  }

  return (data ?? []) as DbCostCenter[];
}

export async function insertCostCenter(
  input: CostCenterInput
): Promise<DbCostCenter> {
  const { data, error } = await supabase
    .from("cost_centers")
    .insert({
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      is_active: input.is_active,
    })
    .select("*")
    .single();

  if (error) {
    console.error("Errore insertCostCenter:", error);
    throw error;
  }

  return data as DbCostCenter;
}

export async function updateCostCenter(
  id: string,
  input: CostCenterInput
): Promise<DbCostCenter> {
  const { data, error } = await supabase
    .from("cost_centers")
    .update({
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      is_active: input.is_active,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error("Errore updateCostCenter:", error);
    throw error;
  }

  return data as DbCostCenter;
}

export async function deleteCostCenter(id: string): Promise<void> {
  const { error } = await supabase
    .from("cost_centers")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Errore deleteCostCenter:", error);
    throw error;
  }
}
