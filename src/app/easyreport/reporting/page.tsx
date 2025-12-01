import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reportistica | EasyReport",
};

export default function ReportingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <h1 className="text-xl font-semibold mb-2">Reportistica di analisi</h1>
      <p className="text-sm text-slate-300">
        Qui monterai i layout P&amp;L, BS, CF, analisi per driver, variance
        analysis e dashboard direzionali.
      </p>
    </div>
  );
}
