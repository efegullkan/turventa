import { Check } from "lucide-react";

const STEPS = [
  { number: 1, label: "Acente Bilgileri" },
  { number: 2, label: "Marka Kimliği" },
  { number: 3, label: "Web Sitesi Adresi" },
  { number: 4, label: "İlk Tur", optional: true },
  { number: 5, label: "Önizleme ve Yayınla" },
];

export function ProgressSteps({ currentStep }: { currentStep: number }) {
  return (
    <div className="flex items-center justify-between">
      {STEPS.map((step, index) => {
        const isComplete = step.number < currentStep;
        const isCurrent = step.number === currentStep;
        return (
          <div key={step.number} className="flex flex-1 items-center">
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                  isComplete
                    ? "bg-brand text-white"
                    : isCurrent
                      ? "border-2 border-brand text-brand"
                      : "border border-border text-muted"
                }`}
              >
                {isComplete ? <Check className="h-4 w-4" /> : step.number}
              </div>
              <span
                className={`hidden text-center text-[11px] sm:block ${
                  isCurrent ? "font-medium text-dark" : "text-muted"
                }`}
              >
                {step.label}
                {step.optional ? <span className="block text-[10px] text-muted">(isteğe bağlı)</span> : null}
              </span>
            </div>
            {index < STEPS.length - 1 ? (
              <div className={`mx-1 h-px flex-1 ${isComplete ? "bg-brand" : "bg-border"}`} />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
