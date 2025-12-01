// src/hooks/useScenarios.ts
"use client";

import { useEffect, useState, useCallback } from "react";
import {
  fetchScenarios,
  addScenario as repoAddScenario,
  editScenario as repoEditScenario,
  deleteScenario as repoDeleteScenario,
  type DbScenario,
} from "@/lib/scenarios-repository";

export function useScenarios() {
  const [scenarios, setScenarios] = useState<DbScenario[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchScenarios();
      setScenarios(data);
    } catch (err: any) {
      console.error("Errore useScenarios.load:", err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const addScenario = useCallback(
    async (input: {
      code: string;
      name: string;
      description: string | null;
      is_active: boolean;
    }) => {
      const created = await repoAddScenario(input);
      setScenarios((prev) => [...prev, created]);
    },
    []
  );

  const editScenario = useCallback(
    async (
      id: string,
      input: {
        code: string;
        name: string;
        description: string | null;
        is_active: boolean;
      }
    ) => {
      const updated = await repoEditScenario(id, input);
      setScenarios((prev) =>
        prev.map((s) => (s.id === id ? updated : s))
      );
    },
    []
  );

  const deleteScenario = useCallback(async (id: string) => {
    await repoDeleteScenario(id);
    setScenarios((prev) => prev.filter((s) => s.id !== id));
  }, []);

  return {
    scenarios,
    loading,
    error,
    reload: load,
    addScenario,
    editScenario,
    deleteScenario,
  };
}
