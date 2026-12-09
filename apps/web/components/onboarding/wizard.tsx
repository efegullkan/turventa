"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AgencyDTO, OnboardingStatusDTO } from "@turventa/shared";
import { ProgressSteps } from "./progress-steps";
import { StepBusinessInfo } from "./step-business-info";
import { StepBranding } from "./step-branding";
import { StepSlug } from "./step-slug";
import { StepFirstTour } from "./step-first-tour";
import { StepPreview } from "./step-preview";
import { useAuthContext } from "@/lib/auth-context";

interface OnboardingWizardProps {
  agency: AgencyDTO;
  initialStep: number;
}

export function OnboardingWizard({ agency, initialStep }: OnboardingWizardProps) {
  const router = useRouter();
  const { setAgency, setOnboarding } = useAuthContext();
  const [currentAgency, setCurrentAgency] = useState<AgencyDTO>(agency);
  const [step, setStep] = useState(Math.min(Math.max(initialStep, 1), 5));

  function applyProgress(onboarding: OnboardingStatusDTO, agencyPatch?: Partial<AgencyDTO>) {
    if (agencyPatch) {
      setCurrentAgency((prev) => ({ ...prev, ...agencyPatch }));
    }
    setOnboarding(onboarding);
    setStep(Math.min(onboarding.step, 5));
  }

  function handlePublished(onboarding: OnboardingStatusDTO) {
    setOnboarding(onboarding);
    setAgency(currentAgency);
    router.replace("/dashboard");
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <div className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
        <ProgressSteps currentStep={step} />
      </div>

      <div className="rounded-2xl border border-border bg-white p-6 shadow-sm sm:p-8">
        {step === 1 ? (
          <StepBusinessInfo agency={currentAgency} onSaved={applyProgress} />
        ) : null}
        {step === 2 ? (
          <StepBranding
            agency={currentAgency}
            onSaved={applyProgress}
            onBack={() => setStep(1)}
          />
        ) : null}
        {step === 3 ? (
          <StepSlug agency={currentAgency} onSaved={applyProgress} onBack={() => setStep(2)} />
        ) : null}
        {step === 4 ? (
          <StepFirstTour
            onSaved={(onboarding) => applyProgress(onboarding)}
            onBack={() => setStep(3)}
          />
        ) : null}
        {step === 5 ? (
          <StepPreview agency={currentAgency} onPublished={handlePublished} onBack={() => setStep(4)} />
        ) : null}
      </div>
    </div>
  );
}
