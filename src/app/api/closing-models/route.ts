// src/app/api/closing-models/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
// import type { Database } from "@/lib/database.types"; // se ce l'hai

type ClosingRuleType = "AUTOMATIC_ADJUSTMENTS" | "ALLOCATION_RULES";

interface ClosingModelRow {
  id: string;
  code: string;
  description: string;
  model_type: ClosingRuleType;
  last_modified: string;
}

// 🔧 Client Supabase lato server (senza auth-helpers)
function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Supabase URL o KEY non configurati. Verifica le env: NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY / NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  // se hai i tipi generati: createClient<Database>(...)
  return createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
}

function mapRowToModel(row: ClosingModelRow) {
  return {
    id: row.id,
    code: row.code,
    description: row.description,
    type: row.model_type,
    lastModified: row.last_modified,
  };
}

export async function GET() {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("closing_models")
    .select("id, code, description, model_type, last_modified")
    .order("last_modified", { ascending: false });

  if (error) {
    console.error("[closing_models] GET error:", error);
    return NextResponse.json(
      { error: "Errore lettura modelli di closing" },
      { status: 500 }
    );
  }

  const models = (data ?? []).map(mapRowToModel);
  return NextResponse.json(models);
}

export async function POST(req: Request) {
  const supabase = getSupabaseServerClient();

  const body = await req.json().catch(() => null);

  if (!body) {
    return NextResponse.json(
      { error: "Body JSON non valido" },
      { status: 400 }
    );
  }

  const { code, description, type } = body as {
    code?: string;
    description?: string;
    type?: ClosingRuleType;
  };

  if (!code || !description || !type) {
    return NextResponse.json(
      { error: "Code, description e type sono obbligatori" },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("closing_models")
    .insert({
      code,
      description,
      model_type: type,
      last_modified: now,
    })
    .select("id, code, description, model_type, last_modified")
    .single();

  if (error) {
    console.error("[closing_models] POST error:", error);
    return NextResponse.json(
      { error: "Errore creazione modello di closing", details: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json(mapRowToModel(data as ClosingModelRow), {
    status: 201,
  });
}
