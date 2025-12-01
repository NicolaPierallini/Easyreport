// src/lib/divisions-repository.ts
import { supabase } from "./supabaseClient";

export type DbDivision = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
};

export type DivisionInput = {
  code: string;
  name: string;
  description?: string | null;
  is_active: boolean;
};

export async function fetchDivisions(): Promise<DbDivision[]> {
  const { data, error } = await supabase
    .from("divisions")
    .select("*")
    .order("code", { ascending: true });

  if (error) {
    console.error("Errore fetchDivisions:", error);
    throw error;
  }

  return (data ?? []) as DbDivision[];
}

export async function insertDivision(
  input: DivisionInput
): Promise<DbDivision> {
  const { data, error } = await supabase
    .from("divisions")
    .insert({
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      is_active: input.is_active,
    })
    .select("*")
    .single();

  if (error) {
    console.error("Errore insertDivision:", error);
    throw error;
  }

  return data as DbDivision;
}

export async function updateDivision(
  id: string,
  input: DivisionInput
): Promise<DbDivision> {
  const { data, error } = await supabase
    .from("divisions")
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
    console.error("Errore updateDivision:", error);
    throw error;
  }

  return data as DbDivision;
}

export async function deleteDivision(id: string): Promise<void> {
  const { error } = await supabase
    .from("divisions")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Errore deleteDivision:", error);
    throw error;
  }
}
