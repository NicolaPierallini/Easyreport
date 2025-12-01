// src/app/easyreport/page.tsx
import type { Metadata } from "next";
//import LandingShell from "@/components/easyreport/LandingShell";
import DashboardClosingContent from "@/components/easyreport/DashboardClosingContent";

export const metadata: Metadata = {
  title: "EasyReport | Closing & Financial Reporting",
  description:
    "Workspace per la gestione del processo di closing, regole di reporting e modello dimensionale.",
};

export default function EasyReportPage() {
  // Server Component → nessun useState/useEffect qui
  // LandingShell mostrerà automaticamente la DASHBOARD originale,
  // perché nessun children viene passato.
  //return <LandingShell />;
  return <DashboardClosingContent />;
}

