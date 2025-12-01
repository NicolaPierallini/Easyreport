import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cost allocation | EasyReport",
};

export default function CostAllocationPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <h1 className="text-xl font-semibold mb-2">Modello di cost allocation</h1>
      <p className="text-sm text-slate-300">
        Qui configurerai driver, matrici di allocazione e logica di calcolo
        (per entità, cost center, linee di prodotto, ecc.).
      </p>
    </div>
  );
}
