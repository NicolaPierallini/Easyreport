// src/app/api/reports/bs/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getBsReport, BsReportRequest } from "@/lib/reporting/bs-service";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as BsReportRequest;

    const result = await getBsReport(body);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("[API] /api/reports/bs error:", {
      message: error?.message,
      stack: error?.stack,
    });
    return new NextResponse(
      JSON.stringify({ error: "Errore generazione BS", details: error?.message }),
      { status: 500 }
    );
  }
}
