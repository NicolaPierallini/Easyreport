// src/components/easyreport/LandingShell.tsx
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const mainNav = [
  { name: "Dashboard closing", href: "/easyreport" },
  { name: "Calendario attività", href: "/easyreport/calendar" },
  { name: "Modello dati", href: "/easyreport/model" },
  { name: "Regole di closing", href: "/easyreport/closing-rules" },
  { name: "Cost allocation", href: "/easyreport/cost-allocation" },
  { name: "Reportistica", href: "/easyreport/reporting" },
];

const secondaryNav = [
  { name: "Impostazioni", href: "/easyreport/settings" },
  { name: "Sicurezza & ruoli", href: "/easyreport/security" },
  { name: "Log di processo", href: "/easyreport/log" },
];

function classNames(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

type ClosingContext = {
  period: string;
  scenario: "Actual" | "Budget" | "Forecast";
  version: string;
};

const defaultContext: ClosingContext = {
  period: "2025-M12",
  scenario: "Actual",
  version: "Working",
};

type LandingShellProps = {
  children?: React.ReactNode;
  titleOverride?: string;
};

export default function LandingShell({ children, titleOverride }: LandingShellProps) {
  const pathname = usePathname();
  const context = defaultContext;

  // mobile open/close
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  // desktop: collapsed + width
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [sidebarWidth, setSidebarWidth] = React.useState(288); // px ~ w-72

  const isResizingRef = React.useRef(false);
  const startXRef = React.useRef(0);
  const startWidthRef = React.useRef(288);

  const minSidebarWidth = 220;
  const maxSidebarWidth = 420;

  // mouse move / up global handlers
  React.useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (!isResizingRef.current) return;
      const delta = e.clientX - startXRef.current;
      let next = startWidthRef.current + delta;
      if (next < minSidebarWidth) next = minSidebarWidth;
      if (next > maxSidebarWidth) next = maxSidebarWidth;
      setSidebarWidth(next);
    }

    function handleMouseUp() {
      if (!isResizingRef.current) return;
      isResizingRef.current = false;
      document.body.style.userSelect = "";
    }

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  const startResize = (e: React.MouseEvent<HTMLDivElement>) => {
    if (sidebarCollapsed) return; // se è nascosta non facciamo nulla
    isResizingRef.current = true;
    startXRef.current = e.clientX;
    startWidthRef.current = sidebarWidth;
    document.body.style.userSelect = "none";
  };

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="flex min-h-screen">
        {/* --- SIDEBAR MOBILE OVERLAY --- */}
        <div
          className={classNames(
            "fixed inset-0 z-40 flex lg:hidden transition",
            sidebarOpen ? "" : "pointer-events-none"
          )}
        >
          {/* Backdrop */}
          <div
            className={classNames(
              "fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity",
              sidebarOpen ? "opacity-100" : "opacity-0"
            )}
            onClick={() => setSidebarOpen(false)}
          />
          {/* Sidebar panel mobile (non resizable) */}
          <aside
            className={classNames(
              "relative z-50 w-72 bg-slate-950 border-r border-slate-800 px-4 py-4 flex flex-col transform transition-transform",
              sidebarOpen ? "translate-x-0" : "-translate-x-full"
            )}
          >
            <SidebarHeader onClose={() => setSidebarOpen(false)} />
            <SidebarNav pathname={pathname} />
          </aside>
        </div>

        {/* --- SIDEBAR + RESIZER DESKTOP --- */}
        {/* Quando collapsed = true, sidebar e resizer NON vengono renderizzati */}
        {!sidebarCollapsed && (
          <>
            <aside
              className="hidden lg:flex flex-col bg-slate-950/80 backdrop-blur border-r border-slate-800"
              style={{ width: sidebarWidth }}
            >
              <div className="flex-1 px-5 py-6 flex flex-col">
                <SidebarHeader />
                <SidebarNav pathname={pathname} />
              </div>
              <SidebarFooter />
            </aside>

            {/* Resizer handle */}
            <div
              onMouseDown={startResize}
              className="hidden lg:block w-1 cursor-col-resize bg-transparent hover:bg-slate-700/60"
            />
          </>
        )}

        {/* --- MAIN AREA --- */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top bar */}
          <header className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/80 backdrop-blur px-3 py-3 lg:px-6">
            <div className="flex items-center gap-2">
              {/* Mobile: apri sidebar */}
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-lg border border-slate-700 px-2 py-1 text-sm text-slate-200 hover:bg-slate-800 lg:hidden"
                onClick={() => setSidebarOpen(true)}
              >
                <span className="sr-only">Apri navigazione</span>
                ☰
              </button>

              {/* Desktop: mostra/nascondi sidebar */}
              <button
                type="button"
                className="hidden lg:inline-flex items-center justify-center rounded-lg border border-slate-700 px-2 py-1 text-sm text-slate-200 hover:bg-slate-800"
                onClick={toggleSidebarCollapsed}
              >
                <span className="sr-only">Mostra/nascondi sidebar</span>
                {sidebarCollapsed ? "☰" : "⟨⟨"}
              </button>

              <div className="flex flex-col">
                <span className="text-xs uppercase tracking-wide text-slate-400">
                  {context.scenario} · {context.period} · {context.version}
                </span>
                <h1 className="text-sm sm:text-base font-semibold text-slate-50">
                  {titleOverride ?? "Dashboard di closing & reporting"}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs text-slate-300">
                  Periodo corrente:{" "}
                  <span className="font-medium">{context.period}</span>
                </span>
              </div>
              <button
                type="button"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-indigo-500/40 bg-indigo-600/10 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-600/20"
              >
                ⟳
                <span>Sincronizza dati</span>
              </button>

              {/* User badge */}
              <div className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-2 py-1">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500 text-xs font-semibold">
                  FP
                </div>
                <div className="hidden sm:flex flex-col leading-tight">
                  <span className="text-xs font-medium text-slate-100">
                    Finance Platform
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Admin · Group Controlling
                  </span>
                </div>
              </div>
            </div>
          </header>

          {/* Main content */}
          <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
            <div className="mx-auto max-w-6xl space-y-6">
              {children ?? <DashboardContent />}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

/* --- COMPONENTI ORIGINALI --- */

type SidebarHeaderProps = {
  onClose?: () => void;
};

function SidebarHeader({ onClose }: SidebarHeaderProps) {
  return (
    <div className="mb-6 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-500 text-sm font-bold text-white shadow-lg shadow-indigo-500/40">
          CF
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-slate-50">
            Closing Factory
          </span>
          <span className="text-[11px] uppercase tracking-wide text-slate-400">
            Test React workspace
          </span>
        </div>
      </div>
      {onClose && (
        <button
          type="button"
          className="inline-flex lg:hidden rounded-full border border-slate-700 p-1 text-slate-300 hover:bg-slate-800"
          onClick={onClose}
        >
          ✕
        </button>
      )}
    </div>
  );
}

type SidebarNavProps = {
  pathname: string | null;
};

function SidebarNav({ pathname }: SidebarNavProps) {
  return (
    <>
      <nav className="space-y-1">
        <p className="px-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">
          Processo di closing
        </p>
        <ul className="mt-1 space-y-1">
          {mainNav.map((item) => {
            const isCurrent =
              pathname === item.href ||
              (item.href !== "/easyreport" && pathname?.startsWith(item.href));

            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={classNames(
                    "flex items-center justify-between rounded-xl px-3 py-2 text-sm transition",
                    isCurrent
                      ? "bg-slate-800 text-slate-50"
                      : "text-slate-300 hover:bg-slate-900 hover:text-slate-50"
                  )}
                >
                  <span>{item.name}</span>
                  {isCurrent && (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav className="mt-6 space-y-1">
        <p className="px-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">
          Governance &amp; configurazione
        </p>
        <ul className="mt-1 space-y-1">
          {secondaryNav.map((item) => {
            const isCurrent =
              pathname === item.href ||
              (item.href !== "/easyreport" && pathname?.startsWith(item.href));

            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={classNames(
                    "flex items-center rounded-xl px-3 py-2 text-sm transition",
                    isCurrent
                      ? "bg-slate-800 text-slate-50"
                      : "text-slate-300 hover:bg-slate-900 hover:text-slate-50"
                  )}
                >
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

function SidebarFooter() {
  return (
    <div className="border-t border-slate-800 px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-[11px] text-slate-400">Ambiente</span>
          <span className="text-xs font-medium text-slate-100">
            Sandbox · Test React
          </span>
        </div>
        <button className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-[11px] text-slate-200 hover:bg-slate-800">
          Passa a PROD
        </button>
      </div>
    </div>
  );
}

type KpiCardProps = {
  label: string;
  value: string;
  badge: string;
  trend: string;
  trendPositive?: boolean;
  tooltip?: string;
};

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

/** Dashboard identica a quella originale */
function DashboardContent() {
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
          <div className="flex items-center justify-between gap-2 mb-4">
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
          <h2 className="text-sm font-semibold text-slate-50 mb-1.5">
            Prossimi step critici
          </h2>
          <p className="text-xs text-slate-400 mb-4">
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
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-50">
              Preview modello di reporting
            </h2>
            <span className="rounded-full border border-slate-700 px-2.5 py-0.5 text-[11px] text-slate-300">
              Placeholder
            </span>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Qui potrai montare i layout di reporting (P&amp;L, BS, CF,
            driver view) alimentati dal modello dimensionale.
          </p>
          <div className="h-40 rounded-xl border border-dashed border-slate-700 bg-slate-900/60 flex items-center justify-center text-[11px] text-slate-500">
            Area placeholder per tabelle / grafici React (pivot, charts,
            ecc.).
          </div>
        </div>

        {/* Attività recenti */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-50">
              Attività recenti
            </h2>
            <button className="text-[11px] text-slate-300 hover:text-slate-100">
              Vedi tutto
            </button>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Log sintetico delle ultime operazioni di closing e upload
            dati.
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
