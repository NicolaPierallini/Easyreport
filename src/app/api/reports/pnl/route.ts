// src/app/api/reports/pnl/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getPnlReport } from "@/lib/reporting/pnl-service";
import { PnlReportRequest } from "@/lib/reporting/reporting-types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as PnlReportRequest;

    const result = await getPnlReport(body);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("[API] /api/reports/pnl error:", {
      message: error?.message,
      stack: error?.stack,
    });
    return new NextResponse(
      JSON.stringify({
        error: "Errore generazione P&L",
        details: error?.message,
      }),
      { status: 500 }
    );
  }
}
