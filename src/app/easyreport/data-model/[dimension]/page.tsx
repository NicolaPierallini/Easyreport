"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getDimensionConfig } from "../../model/dimensions-config";

import AccountDimensionModule from "./components/AccountDimensionModule";
import CostCenterDimensionModule from "./components/CostCenterDimensionModule";
import DivisionDimensionModule from "./components/DivisionDimensionModule";
import LegalEntityDimensionModule from "./components/LegalEntityDimensionModule";
import GenericDimensionModule from "./components/GenericDimensionModule";
import ScenarioDimensionModule from "./components/ScenarioDimensionModule";
import VersionDimensionModule from "./components/VersionDimensionModule";
import PeriodDimensionModule from "./components/PeriodDimensionModule";

export default function DimensionDetailPage() {
  const params = useParams<{ dimension: string }>();

  const rawDimension = params.dimension;
  const dimensionKey = Array.isArray(rawDimension)
    ? rawDimension[0]
    : rawDimension;

  const dimConfig = getDimensionConfig(dimensionKey ?? "");

  if (!dimConfig) {
    return (
      <div className="p-6">
        <p className="text-sm text-red-400">
          Dimensione non riconosciuta: <strong>{dimensionKey}</strong>
        </p>
        <Link
          href="/easyreport/model"
          className="mt-3 inline-block text-sm text-indigo-400 hover:underline"
        >
          ← Torna al modello dati
        </Link>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col gap-6 p-6">
      {/* HEADER COMUNE */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <nav className="mb-1 text-xs text-slate-500">
            <Link href="/easyreport/model" className="hover:text-slate-300">
              Modello dati
            </Link>{" "}
            <span className="mx-1">/</span>
            <span className="text-slate-300">{dimConfig.label}</span>
          </nav>
          <h1 className="text-2xl font-semibold tracking-tight">
            {dimConfig.label}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            {dimConfig.description}
          </p>
        </div>
      </div>

      {/* MODULI SPECIFICI PER DIMENSIONE */}
      {dimConfig.key === "account" && (
        <AccountDimensionModule dimConfig={dimConfig} />
      )}

      {dimConfig.key === "cost-center" && (
        <CostCenterDimensionModule dimConfig={dimConfig} />
      )}

      {dimConfig.key === "division" && (
        <DivisionDimensionModule dimConfig={dimConfig} />
      )}

      {dimConfig.key === "legal-entity" && (
        <LegalEntityDimensionModule dimConfig={dimConfig} />
      )}

      {dimConfig.key === "scenario" && (
        <ScenarioDimensionModule dimConfig={dimConfig} />
      )}

      {dimConfig.key === "version" && (
        <VersionDimensionModule dimConfig={dimConfig} />
      )}

      {dimConfig.key === "period" && (
        <PeriodDimensionModule dimConfig={dimConfig} />
      )}

      {dimConfig.key !== "account" &&
        dimConfig.key !== "cost-center" &&
        dimConfig.key !== "division" &&
        dimConfig.key !== "legal-entity" &&
        dimConfig.key !== "scenario" &&
        dimConfig.key !== "period" &&
        dimConfig.key !== "version" && (
          <GenericDimensionModule dimConfig={dimConfig} />
        )}
    </div>
  );
}
