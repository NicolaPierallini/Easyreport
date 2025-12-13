// src/app/api/closing-models/[id]/automatic-rules/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type TreatmentType = "IMPOSE_FROM_SUBSYSTEM" | "IMPOSE_BUDGET";

interface AutomaticRuleRow {
  id: string;
  closing_model_id: string;
  rule_number: number;
  name: string;
  description: string | null;
  active: boolean;
  pov: any;
  treatment_type: string;
  subsystem_code: string | null;
  created_at: string;
  updated_at: string;
}

// 🔧 Client Supabase lato server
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

function mapRowToAutomaticRule(row: AutomaticRuleRow) {
  const treatmentType =
    (row.treatment_type as TreatmentType) ?? "IMPOSE_BUDGET";

  return {
    id: row.id,
    order: row.rule_number,
    name: row.name,
    description: row.description ?? "",
    active: row.active,
    pov: row.pov ?? {},

    // placeholder per i campi tecnici non ancora in tabella
    mode: "ABSOLUTE",
    sourceAccount: "",
    sourceEntity: "",
    sourceScenario: "Actual",
    sourcePeriodOffset: 0,
    value: 0,
    expression: "",
    targetAccount: "",
    targetEntity: "",
    comment: "",

    treatmentType,
    subsystemCode: row.subsystem_code,
  };
}

/* ============================================================================
 * GET: tutte le regole automatiche di un modello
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
    .from("closing_automatic_adjustment_rules")
    .select(
      `
      id,
      closing_model_id,
      rule_number,
      name,
      description,
      active,
      pov,
      treatment_type,
      subsystem_code,
      created_at,
      updated_at
      `
    )
    .eq("closing_model_id", modelId)
    .order("rule_number", { ascending: true });

  if (error) {
    console.error("[automatic_rules] GET error:", error);
    return NextResponse.json(
      { error: "Errore lettura regole automatiche", details: error.message },
      { status: 500 }
    );
  }

  const rules = (data ?? []).map(mapRowToAutomaticRule);
  return NextResponse.json(rules);
}

/* ============================================================================
 * PUT: salvataggio intero elenco (wipe & insert)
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

  if (!Array.isArray(body)) {
    return NextResponse.json(
      { error: "Body deve essere un array di regole" },
      { status: 400 }
    );
  }

  const rules = body as Array<{
    id: string;
    order: number;
    name: string;
    description?: string;
    active?: boolean;
    pov?: any;
    treatmentType: TreatmentType;
    subsystemCode?: string | null;
  }>;

  // 1) elimino tutte le regole del modello
  const { error: delError } = await supabase
    .from("closing_automatic_adjustment_rules")
    .delete()
    .eq("closing_model_id", modelId);

  if (delError) {
    console.error("[automatic_rules] DELETE-all error:", delError);
    return NextResponse.json(
      {
        error:
          "Errore durante la pulizia delle regole automatiche del modello",
        details: delError.message,
      },
      { status: 500 }
    );
  }

  // 2) inserisco le nuove
  const rowsToInsert = rules.map((r) => ({
    id: r.id,
    closing_model_id: modelId,
    rule_number: r.order,
    name: r.name,
    description: r.description ?? null,
    active: r.active ?? true,
    pov: r.pov ?? {},
    treatment_type: r.treatmentType,
    subsystem_code: r.subsystemCode ?? null,
  }));

  const { data, error } = await supabase
    .from("closing_automatic_adjustment_rules")
    .insert(rowsToInsert)
    .select(
      `
      id,
      closing_model_id,
      rule_number,
      name,
      description,
      active,
      pov,
      treatment_type,
      subsystem_code,
      created_at,
      updated_at
      `
    )
    .order("rule_number", { ascending: true });

  if (error) {
    console.error("[automatic_rules] PUT error:", error);
    return NextResponse.json(
      { error: "Errore salvataggio regole automatiche", details: error.message },
      { status: 500 }
    );
  }

  const mapped = (data ?? []).map(mapRowToAutomaticRule);
  return NextResponse.json(mapped);
}
