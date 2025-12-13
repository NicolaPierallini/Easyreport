// src/app/api/closing-models/[id]/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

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
      "Supabase URL o KEY non configurati. Verifica NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY / NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
}

// Mappa la riga DB nel formato usato dalla UI (ClosingRuleModel)
function mapRowToClosingModel(row: ClosingModelRow) {
  return {
    id: row.id,
    code: row.code,
    description: row.description,
    type: row.model_type,
    lastModified: row.last_modified,
  };
}

/* ============================================================================
 * GET /api/closing-models/[id]
 * ========================================================================== */

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const modelId = id;

  if (!modelId) {
    return NextResponse.json(
      { error: "Model id mancante nella route" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("closing_models")
    .select(
      `
      id,
      code,
      description,
      model_type,
      last_modified
      `
    )
    .eq("id", modelId)
    .single();

  if (error) {
    console.error("[closing_models] GET error:", error);
    return NextResponse.json(
      { error: "Errore lettura modello di closing", details: error.message },
      { status: 500 }
    );
  }

  const mapped = mapRowToClosingModel(data as ClosingModelRow);
  return NextResponse.json(mapped);
}

/* ============================================================================
 * PUT /api/closing-models/[id]
 * (update descrizione / tipo + last_modified)
 * ========================================================================== */

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const modelId = id;

  if (!modelId) {
    return NextResponse.json(
      { error: "Model id mancante nella route" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Body non valido per l'update del modello" },
      { status: 400 }
    );
  }

  const { description, type } = body as {
    description?: string;
    type?: ClosingRuleType;
  };

  const patch: Partial<ClosingModelRow> = {
    last_modified: new Date().toISOString(),
  };

  if (typeof description === "string") {
    patch.description = description;
  }

  if (type) {
    patch.model_type = type;
  }

  const { data, error } = await supabase
    .from("closing_models")
    .update(patch)
    .eq("id", modelId)
    .select(
      `
      id,
      code,
      description,
      model_type,
      last_modified
      `
    )
    .single();

  if (error) {
    console.error("[closing_models] PUT error:", error);
    return NextResponse.json(
      {
        error: "Errore aggiornamento modello di closing",
        details: error.message,
      },
      { status: 500 }
    );
  }

  const mapped = mapRowToClosingModel(data as ClosingModelRow);
  return NextResponse.json(mapped);
}

/* ============================================================================
 * DELETE /api/closing-models/[id]
 * ========================================================================== */

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const modelId = id;

  if (!modelId) {
    return NextResponse.json(
      { error: "Model id mancante nella route" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();

  const { error } = await supabase
    .from("closing_models")
    .delete()
    .eq("id", modelId);

  if (error) {
    console.error("[closing_models] DELETE error:", error);
    return NextResponse.json(
      {
        error: "Errore cancellazione modello di closing",
        details: error.message,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
