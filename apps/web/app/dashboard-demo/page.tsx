"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { enterDashboardDemo } from "@/lib/dashboard-demo/state";

/** Entry point of the dashboard demo: switches demo mode on for this tab and
 * opens the real dashboard, which then answers from example data. */
export default function DashboardDemoEntry() {
  const router = useRouter();

  useEffect(() => {
    enterDashboardDemo();
    router.replace("/dashboard");
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <p className="text-sm text-muted">Demo hazırlanıyor...</p>
    </div>
  );
}
