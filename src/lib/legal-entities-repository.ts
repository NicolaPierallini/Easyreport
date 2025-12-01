// src/lib/legal-entities-repository.ts
import { supabase } from "./supabaseClient";

export type DbLegalEntity = {
  id: string;
  code: string;
  name: string;
  legal_name: string | null;
  description: string | null;
  country_code: string;
  currency_code: string;
  entity_type: string;
  legal_form: string | null;
  tax_id: string | null;
  registration_number: string | null;
  consolidation_method: string;
  ownership_percentage: number;
  parent_legal_entity_code: string | null;
  primary_gaap: string;
  incorporation_date: string | null; // ISO date
  deactivation_date: string | null;  // ISO date
  is_active: boolean;
};

export type LegalEntityInput = {
  code: string;
  name: string;
  legal_name?: string | null;
  description?: string | null;
  country_code: string;
  currency_code: string;
  entity_type: "HOLDING" | "OPERATING" | "BRANCH" | "SPV" | "JV";
  legal_form?: string | null;
  tax_id?: string | null;
  registration_number?: string | null;
  consolidation_method: "FULL" | "PROPORTIONATE" | "EQUITY" | "NONE";
  ownership_percentage: number;
  parent_legal_entity_code?: string | null;
  primary_gaap: "IFRS" | "LOCAL_GAAP" | "US_GAAP" | "OTHER";
  incorporation_date?: string | null; // "YYYY-MM-DD"
  deactivation_date?: string | null;  // "YYYY-MM-DD"
  is_active: boolean;
};

export async function fetchLegalEntities(): Promise<DbLegalEntity[]> {
  const { data, error } = await supabase
    .from("legal_entities")
    .select("*")
    .order("code", { ascending: true });

  if (error) {
    console.error("Errore fetchLegalEntities:", error);
    throw error;
  }

  return (data ?? []) as DbLegalEntity[];
}

export async function insertLegalEntity(
  input: LegalEntityInput
): Promise<DbLegalEntity> {
  const { data, error } = await supabase
    .from("legal_entities")
    .insert({
      code: input.code,
      name: input.name,
      legal_name: input.legal_name ?? null,
      description: input.description ?? null,
      country_code: input.country_code,
      currency_code: input.currency_code,
      entity_type: input.entity_type,
      legal_form: input.legal_form ?? null,
      tax_id: input.tax_id ?? null,
      registration_number: input.registration_number ?? null,
      consolidation_method: input.consolidation_method,
      ownership_percentage: input.ownership_percentage,
      parent_legal_entity_code: input.parent_legal_entity_code ?? null,
      primary_gaap: input.primary_gaap,
      incorporation_date: input.incorporation_date ?? null,
      deactivation_date: input.deactivation_date ?? null,
      is_active: input.is_active,
    })
    .select("*")
    .single();

  if (error) {
    console.error("Errore insertLegalEntity:", error);
    throw error;
  }

  return data as DbLegalEntity;
}

export async function updateLegalEntity(
  id: string,
  input: LegalEntityInput
): Promise<DbLegalEntity> {
  const { data, error } = await supabase
    .from("legal_entities")
    .update({
      code: input.code,
      name: input.name,
      legal_name: input.legal_name ?? null,
      description: input.description ?? null,
      country_code: input.country_code,
      currency_code: input.currency_code,
      entity_type: input.entity_type,
      legal_form: input.legal_form ?? null,
      tax_id: input.tax_id ?? null,
      registration_number: input.registration_number ?? null,
      consolidation_method: input.consolidation_method,
      ownership_percentage: input.ownership_percentage,
      parent_legal_entity_code: input.parent_legal_entity_code ?? null,
      primary_gaap: input.primary_gaap,
      incorporation_date: input.incorporation_date ?? null,
      deactivation_date: input.deactivation_date ?? null,
      is_active: input.is_active,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error("Errore updateLegalEntity:", error);
    throw error;
  }

  return data as DbLegalEntity;
}

export async function deleteLegalEntity(id: string): Promise<void> {
  const { error } = await supabase
    .from("legal_entities")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Errore deleteLegalEntity:", error);
    throw error;
  }
}
