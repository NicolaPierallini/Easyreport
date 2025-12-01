// src/hooks/useVersions.ts
"use client";

import { useEffect, useState, useCallback } from "react";
import {
  fetchVersions,
  addVersion as repoAddVersion,
  editVersion as repoEditVersion,
  deleteVersion as repoDeleteVersion,
  type DbVersion,
} from "@/lib/versions-repository";

export function useVersions() {
  const [versions, setVersions] = useState<DbVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchVersions();
      setVersions(data);
    } catch (err: any) {
      console.error("Errore useVersions.load:", err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const addVersion = useCallback(
    async (input: {
      code: string;
      name: string;
      description: string | null;
      is_active: boolean;
    }) => {
      const created = await repoAddVersion(input);
      setVersions((prev) => [...prev, created]);
    },
    []
  );

  const editVersion = useCallback(
    async (
      id: string,
      input: {
        code: string;
        name: string;
        description: string | null;
        is_active: boolean;
      }
    ) => {
      const updated = await repoEditVersion(id, input);
      setVersions((prev) =>
        prev.map((v) => (v.id === id ? updated : v))
      );
    },
    []
  );

  const deleteVersion = useCallback(async (id: string) => {
    await repoDeleteVersion(id);
    setVersions((prev) => prev.filter((v) => v.id !== id));
  }, []);

  return {
    versions,
    loading,
    error,
    reload: load,
    addVersion,
    editVersion,
    deleteVersion,
  };
}
