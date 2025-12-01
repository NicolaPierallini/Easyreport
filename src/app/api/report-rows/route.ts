// src/app/api/report-rows/route.ts
import { NextRequest, NextResponse } from "next/server";
import {
  addReportRow,
  fetchReportRows,
  ReportRowInput,
  ReportType,
} from "@/lib/report-rows-repository";

// GET /api/report-rows?reportType=PNL&layoutCode=ANNUAL
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const reportTypeParam = searchParams.get("reportType") as
      | ReportType
      | null;
    const layoutCodeParam = searchParams.get("layoutCode");

    const reportType: ReportType = reportTypeParam ?? "PNL";
    const layoutCode = layoutCodeParam ?? "ANNUAL";

    const rows = await fetchReportRows({
      reportType,
      layoutCode,
    });

    return NextResponse.json(rows);
  } catch (error: any) {
    console.error("[API] GET /api/report-rows error:", {
      message: error?.message,
      stack: error?.stack,
    });

    return NextResponse.json(
      {
        error: "Errore caricamento report_rows",
        details: error?.message,
      },
      { status: 500 }
    );
  }
}

// POST /api/report-rows
// body: ReportRowInput
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ReportRowInput;

    // (opzionale) guardie minime
    if (!body.report_type || !body.layout_code || !body.row_code) {
      return NextResponse.json(
        {
          error: "Dati riga non validi",
          details:
            "Sono richiesti report_type, layout_code e row_code per creare una riga",
        },
        { status: 400 }
      );
    }

    const created = await addReportRow(body);

    return NextResponse.json(created);
  } catch (error: any) {
    console.error("[API] POST /api/report-rows error:", {
      message: error?.message,
      stack: error?.stack,
    });

    return NextResponse.json(
      {
        error: "Errore creazione riga layout",
        details: error?.message,
      },
      { status: 500 }
    );
  }
}
