// src/hooks/useCostCenters.ts
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DbCostCenter,
  CostCenterInput,
  fetchCostCenters,
  insertCostCenter,
  updateCostCenter,
  deleteCostCenter,
} from "@/lib/cost-centers-repository";

export function useCostCenters() {
  const [costCenters, setCostCenters] = useState<DbCostCenter[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const reload = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchCostCenters();
      setCostCenters(data);
    } catch (err: any) {
      console.error("Errore reload cost centers:", err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const addCostCenter = useCallback(
    async (input: CostCenterInput) => {
      const created = await insertCostCenter(input);
      setCostCenters((prev) => [...prev, created].sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0)));
    },
    []
  );

  const editCostCenter = useCallback(
    async (id: string, input: CostCenterInput) => {
      const updated = await updateCostCenter(id, input);
      setCostCenters((prev) =>
        prev
          .map((c) => (c.id === id ? updated : c))
          .sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0))
      );
    },
    []
  );

  const removeCostCenter = useCallback(async (id: string) => {
    await deleteCostCenter(id);
    setCostCenters((prev) => prev.filter((c) => c.id !== id));
  }, []);

  return {
    costCenters,
    loading,
    error,
    reload,
    addCostCenter,
    editCostCenter,
    removeCostCenter,
  };
}
