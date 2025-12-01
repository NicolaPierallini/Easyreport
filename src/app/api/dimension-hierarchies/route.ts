// src/app/api/dimension-hierarchies/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const dimensionType = searchParams.get("dimensionType") || "ACCOUNT";

    const query = supabase
      .from("dimension_hierarchies")
      .select("id, name, description, dimension_type, is_default")
      .eq("dimension_type", dimensionType);

    const { data, error } = await query;

    if (error) {
      console.error("[API] GET /api/dimension-hierarchies error:", error);
      return new NextResponse(
        JSON.stringify({
          error: "Errore caricamento gerarchie",
          details: error.message,
        }),
        { status: 500 }
      );
    }

    return NextResponse.json(data ?? []);
  } catch (error: any) {
    console.error("[API] GET /api/dimension-hierarchies unexpected error:", error);
    return new NextResponse(
      JSON.stringify({
        error: "Errore inatteso caricamento gerarchie",
        details: error?.message,
      }),
      { status: 500 }
    );
  }
}
