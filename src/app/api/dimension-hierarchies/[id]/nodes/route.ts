// src/app/api/dimension-hierarchies/[id]/nodes/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const rawId = id;
  const hierarchyId = decodeURIComponent(rawId).trim();

  console.log("[API NODES] called with:", { rawId, hierarchyId });

  try {
    // DEBUG: vediamo se la tabella ha dati in generale
    const { data: allSample, error: allError } = await supabase
      .from("dimension_hierarchy_nodes")
      .select("hierarchy_id, node_id, code, name, node_type")
      .limit(5);

    console.log("[API NODES] sample ANY rows:", {
      error: allError,
      count: allSample?.length ?? 0,
      rows: allSample,
    });

    // QUERY filtrata per gerarchia
    const { data, error } = await supabase
      .from("dimension_hierarchy_nodes")
      .select(
        "node_id, parent_node_id, code, name, node_type, order, hierarchy_id"
      )
      .eq("hierarchy_id", hierarchyId)
      .order("order", { ascending: true });

    if (error) {
      console.error("[API NODES] error on filtered query:", error);
      return new NextResponse(
        JSON.stringify({
          error: "Errore caricamento nodi gerarchia",
          details: error.message,
        }),
        { status: 500 }
      );
    }

    console.log("[API NODES] filtered rows:", {
      hierarchyId,
      count: data?.length ?? 0,
      rows: data,
    });

    return NextResponse.json(data ?? []);
  } catch (error: any) {
    console.error("[API NODES] unexpected error:", error);
    return new NextResponse(
      JSON.stringify({
        error: "Errore inatteso caricamento nodi gerarchia",
        details: error?.message,
      }),
      { status: 500 }
    );
  }
}
