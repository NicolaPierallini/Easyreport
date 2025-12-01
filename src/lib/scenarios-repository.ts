// src/lib/scenarios-repository.ts
import { supabase } from "./supabaseClient";

export type DbScenario = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
};

export async function fetchScenarios(): Promise<DbScenario[]> {
  const { data, error } = await supabase
    .from("scenario_dimension")
    .select("*")
    .order("code", { ascending: true });

  if (error) {
    console.error("Errore fetchScenarios:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw error;
  }

  return (data ?? []) as DbScenario[];
}

export async function addScenario(input: {
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
}): Promise<DbScenario> {
  const { data, error } = await supabase
    .from("scenario_dimension")
    .insert([input])
    .select("*")
    .single();

  if (error) {
    console.error("Errore addScenario:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw error;
  }

  return data as DbScenario;
}

export async function editScenario(
  id: string,
  input: {
    code: string;
    name: string;
    description: string | null;
    is_active: boolean;
  }
): Promise<DbScenario> {
  const { data, error } = await supabase
    .from("scenario_dimension")
    .update(input)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error("Errore editScenario:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw error;
  }

  return data as DbScenario;
}

export async function deleteScenario(id: string): Promise<void> {
  const { error } = await supabase
    .from("scenario_dimension")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Errore deleteScenario:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw error;
  }
}
