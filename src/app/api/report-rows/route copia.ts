// src/app/api/report-rows/route.ts
import { NextRequest, NextResponse } from "next/server";
import {
  addReportRow,
  fetchReportRows,
  ReportRowInput,
  ReportType,
} from "@/lib/report-rows-repository";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const reportType = (searchParams.get("reportType") || "PNL") as ReportType;
    const layoutCode = searchParams.get("layoutCode") || "ANNUAL";

    const rows = await fetchReportRows({ reportType, layoutCode });

    return NextResponse.json(rows);
  } catch (error: any) {
    console.error("[API] GET /api/report-rows error:", error);
    return new NextResponse(
      JSON.stringify({
        error: "Errore caricamento report_rows",
        details: error?.message,
      }),
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ReportRowInput;

    const created = await addReportRow(body);

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    console.error("[API] POST /api/report-rows error:", error);
    return new NextResponse(
      JSON.stringify({
        error: "Errore creazione riga layout",
        details: error?.message,
      }),
      { status: 500 }
    );
  }
}
