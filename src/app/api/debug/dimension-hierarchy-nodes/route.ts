// src/app/api/debug/dimension-hierarchy-nodes/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";

export async function GET(_req: NextRequest) {
  try {
    const { data, error } = await supabase
      .from("dimension_hierarchy_nodes")
      .select("hierarchy_id, node_id, code, name, node_type")
      .limit(20);

    console.log("[API DEBUG NODES] rows:", {
      error,
      count: data?.length ?? 0,
      rows: data,
    });

    if (error) {
      return new NextResponse(
        JSON.stringify({
          error: "Errore lettura nodi (debug)",
          details: error.message,
        }),
        { status: 500 }
      );
    }

    return NextResponse.json(data ?? []);
  } catch (error: any) {
    console.error("[API DEBUG NODES] unexpected error:", error);
    return new NextResponse(
      JSON.stringify({
        error: "Errore inatteso lettura nodi (debug)",
        details: error?.message,
      }),
      { status: 500 }
    );
  }
}
