// src/hooks/useAccounts.ts
"use client";

import { useEffect, useState, useCallback } from "react";
import {
  DbAccount,
  fetchAccounts,
  createAccount,
  updateAccount,
  deleteAccount,
  UpsertAccountInput,
} from "@/lib/accounts-repository";

export function useAccounts() {
  const [accounts, setAccounts] = useState<DbAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAccounts();
      setAccounts(data);
    } catch (err: any) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addAccount = useCallback(
    async (input: UpsertAccountInput) => {
      const created = await createAccount(input);
      setAccounts((prev) => [...prev, created]);
      return created;
    },
    []
  );

  const editAccount = useCallback(
    async (id: string, changes: Partial<UpsertAccountInput>) => {
      const updated = await updateAccount(id, changes);
      setAccounts((prev) =>
        prev.map((a) => (a.id === id ? updated : a))
      );
      return updated;
    },
    []
  );

  const removeAccount = useCallback(async (id: string) => {
    await deleteAccount(id);
    setAccounts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  return {
    accounts,
    loading,
    error,
    reload: load,
    addAccount,
    editAccount,
    removeAccount,
  };
}
