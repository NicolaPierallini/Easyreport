// src/components/easyreport/DashboardClosingContent.tsx
import React from "react";

type KpiCardProps = {
  label: string;
  value: string;
  badge: string;
  trend: string;
  trendPositive?: boolean;
  tooltip?: string;
};

function classNames(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

function KpiCard({
  label,
  value,
  badge,
  trend,
  trendPositive,
  tooltip,
}: KpiCardProps) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/40 px-4 py-3 sm:px-4 sm:py-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] text-slate-300">
          {badge}
        </span>
      </div>
      <p className="text-lg sm:text-xl font-semibold text-slate-50">{value}</p>
      <p
        className={classNames(
          "mt-1 text-[11px]",
          trendPositive ? "text-emerald-300" : "text-amber-300"
        )}
      >
        {trend}
      </p>
      {tooltip && (
        <p className="mt-1 text-[10px] text-slate-500 leading-snug">
          {tooltip}
        </p>
      )}
    </div>
  );
}

export default function DashboardClosingContent() {
  return (
    <>
      {/* KPI row */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Stato chiusura"
          value="On track"
          badge="Workflow"
          trend="+2 task completati"
          trendPositive
          tooltip="Indicatori calcolati sui task del calendario per scenario/periodo correnti."
        />
        <KpiCard
          label="Task aperti"
          value="42"
          badge="Calendario closing"
          trend="12 critici"
          trendPositive={false}
          tooltip="Conteggio task non completati filtrati per periodo, scenario e entità legale."
        />
        <KpiCard
          label="Adjustment di periodo"
          value="18"
          badge="Journal entry"
          trend="4 nuovi oggi"
          trendPositive={false}
          tooltip="Numero di posting di adjustment nel modello fact (dimensioni: company, account, scenario, version)."
        />
        <KpiCard
          label="Driver di allocazione"
          value="9"
          badge="Driver model"
          trend="Ultimo update: ieri"
          trendPositive
          tooltip="Numero di driver attivi per il modello di cost allocation del periodo corrente."
        />
      </section>

      {/* Timeline + prossimi step */}
      <section className="grid gap-4 lg:grid-cols-3">
        {/* Timeline closing */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/40 p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-50">
                Timeline closing periodo corrente
              </h2>
              <p className="text-xs text-slate-400">
                Vista sintetica delle principali milestone del processo.
              </p>
            </div>
            <button className="text-xs rounded-full border border-slate-700 px-3 py-1 text-slate-200 hover:bg-slate-800">
              Apri calendario
            </button>
          </div>
          <div className="space-y-3">
            {[
              {
                label: "Cut-off transazioni",
                date: "T-5",
                status: "Completato",
                color: "bg-emerald-400",
              },
              {
                label: "Riconciliazioni intercompany",
                date: "T-3",
                status: "In corso",
                color: "bg-amber-400",
              },
              {
                label: "Posting adjustment & allocazioni",
                date: "T-1",
                status: "Non avviato",
                color: "bg-slate-500",
              },
              {
                label: "Rilascio report di closing",
                date: "T",
                status: "Non avviato",
                color: "bg-slate-500",
              },
            ].map((step, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-900/60 px-3 py-2.5"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800">
                  <span
                    className={classNames(
                      "h-2 w-2 rounded-full",
                      step.color
                    )}
                  />
                </div>
                <div className="flex-1">
                  <p className="text-[13px] font-medium text-slate-100">
                    {step.label}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Target: <span className="font-mono">{step.date}</span>
                  </p>
                </div>
                <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200">
                  {step.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Prossimi step critici */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 sm:p-5">
          <h2 className="mb-1.5 text-sm font-semibold text-slate-50">
            Prossimi step critici
          </h2>
          <p className="mb-4 text-xs text-slate-400">
            Questo box potrà essere collegato al motore di workflow.
          </p>
          <ul className="space-y-3">
            {[
              {
                title: "Chiudere sottomodulo Revenue",
                owner: "Local finance – Region EU",
                eta: "Oggi · 18:00",
              },
              {
                title: "Validare regole di allocazione HR",
                owner: "Group Controlling",
                eta: "Domani · 12:00",
              },
              {
                title: "Firmare report preliminare P&L",
                owner: "CFO Group",
                eta: "Tra 3 giorni",
              },
            ].map((item, idx) => (
              <li
                key={idx}
                className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2.5"
              >
                <p className="text-[13px] font-medium text-slate-100">
                  {item.title}
                </p>
                <p className="text-[11px] text-slate-400">
                  Owner:{" "}
                  <span className="text-slate-300">{item.owner}</span>
                </p>
                <p className="text-[11px] text-slate-400">
                  Scadenza:{" "}
                  <span className="font-mono text-slate-200">
                    {item.eta}
                  </span>
                </p>
              </li>
            ))}
          </ul>
          <button className="mt-4 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-slate-800">
            Configura regole &amp; SLA
          </button>
        </div>
      </section>

      {/* Reportistica + attività recenti */}
      <section className="grid gap-4 lg:grid-cols-2">
        {/* Preview modello reporting */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-50">
              Preview modello di reporting
            </h2>
            <span className="rounded-full border border-slate-700 px-2.5 py-0.5 text-[11px] text-slate-300">
              Placeholder
            </span>
          </div>
          <p className="mb-4 text-xs text-slate-400">
            Qui potrai montare i layout di reporting (P&amp;L, BS, CF, driver
            view) alimentati dal modello dimensionale.
          </p>
          <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/60 text-[11px] text-slate-500">
            Area placeholder per tabelle / grafici React (pivot, charts, ecc.).
          </div>
        </div>

        {/* Attività recenti */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-50">
              Attività recenti
            </h2>
            <button className="text-[11px] text-slate-300 hover:text-slate-100">
              Vedi tutto
            </button>
          </div>
          <p className="mb-4 text-xs text-slate-400">
            Log sintetico delle ultime operazioni di closing e upload dati.
          </p>
          <ul className="space-y-2.5">
            {[
              "Upload volumi vendite Q4 - Area EMEA",
              "Esecuzione regole di standardizzazione conto economico",
              "Allocazione costi IT su base utenti attivi",
              "Creazione snapshot 'Pre-closing M12'",
            ].map((text, idx) => (
              <li
                key={idx}
                className="flex items-center gap-2 text-[12px] text-slate-200"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
