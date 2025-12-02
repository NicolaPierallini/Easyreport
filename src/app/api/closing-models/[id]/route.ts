// src/app/api/closing-models/[id]/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
// import type { Database } from "@/lib/database.types";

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

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
    },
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

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabaseServerClient();
  const { id } = params;

  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json(
      { error: "Body JSON non valido" },
      { status: 400 }
    );
  }

  const { description, type } = body as {
    description?: string;
    type?: ClosingRuleType;
  };

  if (!description && !type) {
    return NextResponse.json(
      { error: "Nessun campo da aggiornare" },
      { status: 400 }
    );
  }

  const updatePayload: Record<string, unknown> = {
    last_modified: new Date().toISOString(), // 🔥 aggiorniamo sempre Last Modified
  };

  if (description !== undefined) {
    updatePayload.description = description;
  }
  if (type !== undefined) {
    updatePayload.model_type = type;
  }

  const { data, error } = await supabase
    .from("closing_models")
    .update(updatePayload)
    .eq("id", id)
    .select("id, code, description, model_type, last_modified")
    .single();

  if (error) {
    console.error("[closing_models] PUT error:", error);
    return NextResponse.json(
      { error: "Errore aggiornamento modello di closing", details: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json(mapRowToModel(data as ClosingModelRow));
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabaseServerClient();
  const { id } = params;

  const { error } = await supabase
    .from("closing_models")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("[closing_models] DELETE error:", error);
    return NextResponse.json(
      { error: "Errore cancellazione modello di closing", details: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
