// src/hooks/useLegalEntities.ts
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DbLegalEntity,
  LegalEntityInput,
  fetchLegalEntities,
  insertLegalEntity,
  updateLegalEntity,
  deleteLegalEntity,
} from "@/lib/legal-entities-repository";

export function useLegalEntities() {
  const [legalEntities, setLegalEntities] = useState<DbLegalEntity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const reload = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchLegalEntities();
      setLegalEntities(data);
    } catch (err: any) {
      console.error("Errore reload legal entities:", err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const addLegalEntity = useCallback(async (input: LegalEntityInput) => {
    const created = await insertLegalEntity(input);
    setLegalEntities((prev) =>
      [...prev, created].sort((a, b) =>
        a.code < b.code ? -1 : a.code > b.code ? 1 : 0
      )
    );
  }, []);

  const editLegalEntity = useCallback(
    async (id: string, input: LegalEntityInput) => {
      const updated = await updateLegalEntity(id, input);
      setLegalEntities((prev) =>
        prev
          .map((c) => (c.id === id ? updated : c))
          .sort((a, b) =>
            a.code < b.code ? -1 : a.code > b.code ? 1 : 0
          )
      );
    },
    []
  );

  const removeLegalEntity = useCallback(async (id: string) => {
    await deleteLegalEntity(id);
    setLegalEntities((prev) => prev.filter((c) => c.id !== id));
  }, []);

  return {
    legalEntities,
    loading,
    error,
    reload,
    addLegalEntity,
    editLegalEntity,
    removeLegalEntity,
  };
}
