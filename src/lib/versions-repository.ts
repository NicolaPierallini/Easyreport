// src/lib/versions-repository.ts
import { supabase } from "./supabaseClient";

export type DbVersion = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
};

export async function fetchVersions(): Promise<DbVersion[]> {
  const { data, error } = await supabase
    .from("version_dimension")
    .select("*")
    .order("code", { ascending: true });

  if (error) {
    console.error("Errore fetchVersions:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw error;
  }

  return (data ?? []) as DbVersion[];
}

export async function addVersion(input: {
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
}): Promise<DbVersion> {
  const { data, error } = await supabase
    .from("version_dimension")
    .insert([input])
    .select("*")
    .single();

  if (error) {
    console.error("Errore addVersion:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw error;
  }

  return data as DbVersion;
}

export async function editVersion(
  id: string,
  input: {
    code: string;
    name: string;
    description: string | null;
    is_active: boolean;
  }
): Promise<DbVersion> {
  const { data, error } = await supabase
    .from("version_dimension")
    .update(input)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error("Errore editVersion:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw error;
  }

  return data as DbVersion;
}

export async function deleteVersion(id: string): Promise<void> {
  const { error } = await supabase
    .from("version_dimension")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Errore deleteVersion:", {
      message: error.message,
      details: (error as any).details,
      hint: (error as any).hint,
    });
    throw error;
  }
}
