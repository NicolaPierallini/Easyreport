// src/app/easyreport/layout.tsx
'use client'; // mettilo se LandingShell usa useState/useRouter ecc.

import React from "react";
import LandingShell from "@/components/easyreport/LandingShell";

export default function EasyReportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <LandingShell>{children}</LandingShell>;
}
