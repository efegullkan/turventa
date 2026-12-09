"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AgencyDTO, OnboardingStatusDTO, PackageFeatures, PermissionKey, UserDTO } from "@turventa/shared";
import { apiClient, READ_ONLY_EVENT } from "./api-client";
import { clearAuthToken, getAuthToken } from "./auth";
import { DEMO_TOKEN, exitDashboardDemo, isDashboardDemo } from "./dashboard-demo/state";

interface MeResponse {
  user: UserDTO;
  agency: AgencyDTO | null;
  onboarding: OnboardingStatusDTO | null;
  readOnly?: boolean;
  planFeatures?: PackageFeatures;
}

interface AuthContextValue {
  token: string | null;
  user: UserDTO | null;
  agency: AgencyDTO | null;
  onboarding: OnboardingStatusDTO | null;
  isLoading: boolean;
  /** The subscription has run out: everything is visible, nothing can be changed. */
  readOnly: boolean;
  /** What the agency's plan includes (a feature is locked only when explicitly false). */
  planFeatures: PackageFeatures;
  /** True for the agency's main manager (all permissions, team management). */
  isOwner: boolean;
  /** Whether the signed-in user holds a permission. The API enforces every
   * one of these again server-side; this only decides what the UI shows. */
  can: (permission: PermissionKey) => boolean;
  canAny: (...permissions: PermissionKey[]) => boolean;
  logout: () => void;
  setUser: (user: UserDTO) => void;
  setAgency: (agency: AgencyDTO) => void;
  setOnboarding: (onboarding: OnboardingStatusDTO) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserDTO | null>(null);
  const [agency, setAgency] = useState<AgencyDTO | null>(null);
  const [onboarding, setOnboarding] = useState<OnboardingStatusDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [readOnly, setReadOnly] = useState(false);
  const [planFeatures, setPlanFeatures] = useState<PackageFeatures>({});

  // The API can lapse an account mid-session; the first refused change flips us over.
  useEffect(() => {
    const onReadOnly = () => setReadOnly(true);
    window.addEventListener(READ_ONLY_EVENT, onReadOnly);
    return () => window.removeEventListener(READ_ONLY_EVENT, onReadOnly);
  }, []);

  const logout = useCallback(() => {
    // Leaving the demo must never sign out a real session in another tab.
    if (isDashboardDemo()) {
      exitDashboardDemo();
      router.replace("/");
      return;
    }
    clearAuthToken();
    router.replace("/login");
  }, [router]);

  useEffect(() => {
    const demo = isDashboardDemo();
    const storedToken = demo ? DEMO_TOKEN : getAuthToken();
    if (!storedToken) {
      router.replace("/login");
      return;
    }

    setToken(storedToken);

    apiClient
      .get<MeResponse>("/auth/me", storedToken)
      .then((data) => {
        setUser(data.user);
        setAgency(data.agency);
        setOnboarding(data.onboarding);
        setReadOnly(Boolean(data.readOnly));
        setPlanFeatures(data.planFeatures ?? {});
      })
      .catch(() => {
        if (demo) {
          exitDashboardDemo();
          router.replace("/");
          return;
        }
        clearAuthToken();
        router.replace("/login");
      })
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isOwner = user?.role === "admin";
  const can = useCallback(
    (permission: PermissionKey) => Boolean(user?.permissions.includes(permission)),
    [user]
  );
  const canAny = useCallback(
    (...permissions: PermissionKey[]) => permissions.some((permission) => Boolean(user?.permissions.includes(permission))),
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        agency,
        onboarding,
        isLoading,
        readOnly,
        planFeatures,
        isOwner,
        can,
        canAny,
        logout,
        setUser,
        setAgency,
        setOnboarding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuthContext must be used within an AuthProvider");
  }
  return ctx;
}
