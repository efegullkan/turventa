"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AuthProvider, useAuthContext } from "@/lib/auth-context";
import { OnboardingWizard } from "@/components/onboarding/wizard";

function OnboardingContent() {
  const router = useRouter();
  const { agency, onboarding, isLoading } = useAuthContext();

  useEffect(() => {
    if (!isLoading && onboarding?.completed) {
      router.replace("/dashboard");
    }
  }, [isLoading, onboarding, router]);

  if (isLoading || !agency || !onboarding || onboarding.completed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <p className="text-sm text-muted">Yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface py-10 sm:py-14">
      <div className="mx-auto mb-8 max-w-3xl px-4 text-center sm:px-0">
        <span className="text-lg font-bold text-brand">TURVENTA</span>
        <h1 className="mt-3 text-2xl font-semibold text-dark">Acentenizi kuralım</h1>
        <p className="mt-1 text-sm text-muted">
          Birkaç adımda web sitenizi hazırlayıp yayına alalım. İstediğiniz zaman devam edebilirsiniz.
        </p>
      </div>
      <div className="px-4 sm:px-0">
        <OnboardingWizard agency={agency} initialStep={onboarding.step} />
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <AuthProvider>
      <OnboardingContent />
    </AuthProvider>
  );
}
