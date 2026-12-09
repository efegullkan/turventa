"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { SuperAdminDTO } from "@turventa/shared";
import { apiClient } from "./api-client";
import { clearAdminToken, getAdminToken } from "./admin-auth";

interface AdminAuthContextValue {
  token: string | null;
  admin: SuperAdminDTO | null;
  isLoading: boolean;
  logout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

/** Entirely separate provider/context from AuthProvider (the agency one) —
 * no shared state, no shared storage key, so there is no code path by which
 * an agency session could be read as an admin session or vice versa. */
export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [admin, setAdmin] = useState<SuperAdminDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(() => {
    clearAdminToken();
    router.replace("/admin/login");
  }, [router]);

  useEffect(() => {
    const storedToken = getAdminToken();
    if (!storedToken) {
      router.replace("/admin/login");
      setIsLoading(false);
      return;
    }

    setToken(storedToken);

    apiClient
      .get<{ admin: SuperAdminDTO }>("/admin/auth/me", storedToken)
      .then((data) => setAdmin(data.admin))
      .catch(() => {
        clearAdminToken();
        router.replace("/admin/login");
      })
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AdminAuthContext.Provider value={{ token, admin, isLoading, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuthContext(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuthContext must be used within an AdminAuthProvider");
  }
  return ctx;
}
