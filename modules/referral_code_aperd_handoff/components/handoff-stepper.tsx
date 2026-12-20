"use client";

import { Check } from "lucide-react";

export type HandoffStepNumber = 1 | 2 | 3;

const STEPS: Array<{ num: HandoffStepNumber; label: string }> = [
  { num: 1, label: "Pemeriksaan" },
  { num: 2, label: "Tinjau & Setujui" },
  { num: 3, label: "Lanjut ke APERD" },
];

export function HandoffStepper({ activeStep }: { activeStep: HandoffStepNumber }) {
  return (
    <nav aria-label="Tahapan perpindahan ke APERD" className="my-5">
      <ol className="flex items-center gap-2 sm:gap-3">
        {STEPS.map((step, idx) => {
          const isCompleted = step.num < activeStep;
          const isActive = step.num === activeStep;
          return (
            <li
              key={step.num}
              className="flex flex-1 items-center gap-2 last:flex-none"
              aria-current={isActive ? "step" : undefined}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums transition ${
                    isCompleted
                      ? "bg-[#0D9488] text-white"
                      : isActive
                        ? "bg-[#0F172A] text-white ring-4 ring-[#0F172A]/10"
                        : "border border-[#CBD5E1] bg-white text-[#64748B]"
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    step.num
                  )}
                </span>
                <span
                  className={`text-xs font-semibold sm:text-sm ${
                    isActive
                      ? "inline text-[#0F172A]"
                      : isCompleted
                        ? "hidden text-[#0F766E] sm:inline"
                        : "hidden text-[#64748B] sm:inline"
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div
                  className={`h-0.5 flex-1 rounded-full ${
                    step.num < activeStep ? "bg-[#0D9488]" : "bg-[#E2E8F0]"
                  }`}
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
