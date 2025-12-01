// src/app/api/report-rows/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import {
  deleteReportRow,
  editReportRow,
  ReportRowInput,
} from "@/lib/report-rows-repository";

type RouteParams = {
  id: string;
};

// 🔹 PUT /api/report-rows/[id]
// body: ReportRowInput (dalla pagina di configurazione layout)
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<RouteParams> }
) {
  try {
    const { id } = await params; // ✅ sblocco la Promise (Next 16)

    if (!id || id === "undefined" || id === "null") {
      console.error("[API] PUT /api/report-rows/[id] invalid id in params", {
        id,
      });
      return NextResponse.json(
        {
          error: "ID riga non valido",
          details: 'Parametro "id" mancante o non valido nella URL',
        },
        { status: 400 }
      );
    }

    const body = (await req.json()) as ReportRowInput;

    // Facciamo l'update completo usando il repository (per coerenza con POST/DELETE)
    const updatePayload: Partial<ReportRowInput> = {
      report_type: body.report_type,
      layout_code: body.layout_code,
      row_code: body.row_code,
      label: body.label,
      order_index: body.order_index,
      level: body.level,
      is_subtotal: body.is_subtotal,
      invert_sign: body.invert_sign,
      account_hierarchy_id: body.account_hierarchy_id,
      account_hierarchy_node_id: body.account_hierarchy_node_id,
      account_code_filter: body.account_code_filter,
      // 🔸 campi "nuovi" che prima non venivano aggiornati
      row_type: body.row_type,
      formula_expression: body.formula_expression,
    };

    const updated = await editReportRow(id, updatePayload);

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("[API] PUT /api/report-rows/[id] error:", {
      message: error?.message,
      stack: error?.stack,
    });

    return NextResponse.json(
      {
        error: "Errore aggiornamento riga layout",
        details: error?.message,
      },
      { status: 500 }
    );
  }
}

// 🔹 DELETE /api/report-rows/[id]
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<RouteParams> }
) {
  try {
    const { id } = await params; // ✅ sblocco la Promise

    if (!id) {
      console.error("[API] DELETE /api/report-rows/[id] missing id in params");
      return NextResponse.json(
        { error: "ID riga non valido", details: 'Parametro "id" mancante' },
        { status: 400 }
      );
    }

    await deleteReportRow(id);

    return new NextResponse(null, { status: 204 });
  } catch (error: any) {
    console.error("[API] DELETE /api/report-rows/[id] error:", {
      message: error?.message,
      stack: error?.stack,
    });

    return NextResponse.json(
      {
        error: "Errore eliminazione riga layout",
        details: error?.message,
      },
      { status: 500 }
    );
  }
}
