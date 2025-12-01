"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchPeriods,
  addPeriod as repoAddPeriod,
  editPeriod as repoEditPeriod,
  deletePeriod as repoDeletePeriod,
  type DbPeriod,
  type AddPeriodInput,
  type EditPeriodInput,
} from "@/lib/periods-repository";

export function usePeriods() {
  const [periods, setPeriods] = useState<DbPeriod[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPeriods();
      setPeriods(data);
    } catch (err: any) {
      console.error("Errore usePeriods.load:", err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const addPeriod = useCallback(
    async (input: AddPeriodInput) => {
      const created = await repoAddPeriod(input);
      setPeriods((prev) => [...prev, created]);
      return created;
    },
    []
  );

  const editPeriod = useCallback(
    async (input: EditPeriodInput) => {
      const updated = await repoEditPeriod(input);
      setPeriods((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
      return updated;
    },
    []
  );

  const deletePeriod = useCallback(async (id: string) => {
    await repoDeletePeriod(id);
    setPeriods((prev) => prev.filter((p) => p.id !== id));
  }, []);

  return {
    periods,
    loading,
    error,
    reload: load,
    addPeriod,
    editPeriod,
    deletePeriod,
  };
}
