// src/hooks/useDivisions.ts
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DbDivision,
  DivisionInput,
  fetchDivisions,
  insertDivision,
  updateDivision,
  deleteDivision,
} from "@/lib/divisions-repository";

export function useDivisions() {
  const [divisions, setDivisions] = useState<DbDivision[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const reload = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchDivisions();
      setDivisions(data);
    } catch (err: any) {
      console.error("Errore reload divisions:", err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const addDivision = useCallback(async (input: DivisionInput) => {
    const created = await insertDivision(input);
    setDivisions((prev) =>
      [...prev, created].sort((a, b) =>
        a.code < b.code ? -1 : a.code > b.code ? 1 : 0
      )
    );
  }, []);

  const editDivision = useCallback(
    async (id: string, input: DivisionInput) => {
      const updated = await updateDivision(id, input);
      setDivisions((prev) =>
        prev
          .map((c) => (c.id === id ? updated : c))
          .sort((a, b) =>
            a.code < b.code ? -1 : a.code > b.code ? 1 : 0
          )
      );
    },
    []
  );

  const removeDivision = useCallback(async (id: string) => {
    await deleteDivision(id);
    setDivisions((prev) => prev.filter((c) => c.id !== id));
  }, []);

  return {
    divisions,
    loading,
    error,
    reload,
    addDivision,
    editDivision,
    removeDivision,
  };
}
