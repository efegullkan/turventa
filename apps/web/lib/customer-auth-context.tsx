"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { CustomerDTO } from "@turventa/shared";
import { apiClient, ApiClientError } from "./api-client";
import { clearCustomerToken, getCustomerToken, storeCustomerToken } from "./customer-auth";

interface CustomerAuthContextValue {
  agencySlug: string;
  token: string | null;
  customer: CustomerDTO | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { firstName: string; lastName: string; email: string; password: string; phone?: string }) => Promise<void>;
  logout: () => void;
  setCustomer: (customer: CustomerDTO) => void;
}

const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(null);

/** Scoped to one agency's storefront — every call goes through
 * `/api/public/agencies/{agencySlug}/...`, and the session token is stored
 * under a key namespaced by that same slug (see lib/customer-auth.ts), so a
 * customer's login on one agency's site never leaks into or overwrites
 * another agency's session in the same browser. */
export function CustomerAuthProvider({
  agencySlug,
  children,
}: {
  agencySlug: string;
  children: React.ReactNode;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = getCustomerToken(agencySlug);
    if (!stored) {
      setIsLoading(false);
      return;
    }

    apiClient
      .get<{ customer: CustomerDTO }>(`/public/agencies/${agencySlug}/auth/me`, stored)
      .then((data) => {
        setToken(stored);
        setCustomer(data.customer);
      })
      .catch(() => {
        clearCustomerToken(agencySlug);
      })
      .finally(() => setIsLoading(false));
  }, [agencySlug]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiClient.post<{ token: string; customer: CustomerDTO }>(
        `/public/agencies/${agencySlug}/auth/login`,
        { email, password }
      );
      storeCustomerToken(agencySlug, data.token);
      setToken(data.token);
      setCustomer(data.customer);
    },
    [agencySlug]
  );

  const register = useCallback(
    async (input: { firstName: string; lastName: string; email: string; password: string; phone?: string }) => {
      const data = await apiClient.post<{ token: string; customer: CustomerDTO }>(
        `/public/agencies/${agencySlug}/auth/register`,
        input
      );
      storeCustomerToken(agencySlug, data.token);
      setToken(data.token);
      setCustomer(data.customer);
    },
    [agencySlug]
  );

  const logout = useCallback(() => {
    clearCustomerToken(agencySlug);
    setToken(null);
    setCustomer(null);
  }, [agencySlug]);

  return (
    <CustomerAuthContext.Provider
      value={{ agencySlug, token, customer, isLoading, login, register, logout, setCustomer }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth(): CustomerAuthContextValue {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error("useCustomerAuth must be used within a CustomerAuthProvider");
  }
  return ctx;
}

export { ApiClientError };
