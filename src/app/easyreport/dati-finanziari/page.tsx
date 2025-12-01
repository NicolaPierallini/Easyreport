// src/app/easyreport/dati-finanziari/page.tsx
import type { Metadata } from "next";
import FinancialDataTable from "@/components/easyreport/financial-data/FinancialDataTable";

export const metadata: Metadata = {
  title: "EasyReport | Dati Finanziari",
  description:
    "Sezione per la consultazione e l'analisi dei dati finanziari in EasyReport.",
};

export default function DatiFinanziariPage() {
  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Dati Finanziari
          </h1>
          <p className="text-sm text-muted-foreground">
            Fact table di closing con dettaglio per Legal Entity, Account,
            Centro di Costo, Divisione, Scenario, Versione, Periodo e Valuta.
          </p>
        </div>
      </header>

      <FinancialDataTable />
    </div>
  );
}
