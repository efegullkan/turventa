"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { BillingOverviewDTO } from "@turventa/shared";
import { apiClient } from "./api-client";
import { useAuthContext } from "./auth-context";

interface BillingContextValue {
  /** Null for staff users (billing is the main manager's) and until loaded. */
  billing: BillingOverviewDTO | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
  setBilling: (billing: BillingOverviewDTO) => void;
}

const BillingContext = createContext<BillingContextValue>({
  billing: null,
  isLoading: false,
  refresh: async () => undefined,
  setBilling: () => undefined,
});

/** Loads the plan/usage summary once for the whole dashboard so the sidebar
 * widget, the top banner and the in-page nudges all agree. */
export function BillingProvider({ children }: { children: React.ReactNode }) {
  const { token, isOwner } = useAuthContext();
  const [billing, setBilling] = useState<BillingOverviewDTO | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!token || !isOwner) return;
    try {
      setBilling(await apiClient.get<BillingOverviewDTO>("/billing", token));
    } catch {
      // The nudges are optional chrome — a failed fetch just hides them.
    }
  }, [token, isOwner]);

  useEffect(() => {
    if (!token || !isOwner) return;
    setIsLoading(true);
    refresh().finally(() => setIsLoading(false));
  }, [token, isOwner, refresh]);

  const value = useMemo(() => ({ billing, isLoading, refresh, setBilling }), [billing, isLoading, refresh]);
  return <BillingContext.Provider value={value}>{children}</BillingContext.Provider>;
}

export function useBilling(): BillingContextValue {
  return useContext(BillingContext);
}
