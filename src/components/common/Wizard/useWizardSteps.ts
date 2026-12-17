import { useCallback, useState } from 'react';

export interface UseWizardStepsResult<TStep extends number> {
  currentStep: TStep;
  setCurrentStep: React.Dispatch<React.SetStateAction<TStep>>;
  goNext: (canProceed?: boolean) => void;
  goBack: () => void;
  reset: () => void;
}

export function useWizardSteps<TStep extends number>(
  initialStep: TStep,
  maxStep: TStep,
): UseWizardStepsResult<TStep> {
  const [currentStep, setCurrentStep] = useState<TStep>(initialStep);

  const goNext = useCallback(
    (canProceed: boolean = true) => {
      if (!canProceed) return;
      setCurrentStep((prev) => (prev < maxStep ? ((prev + 1) as TStep) : prev));
    },
    [maxStep],
  );

  const goBack = useCallback(() => {
    setCurrentStep((prev) => (prev > 1 ? ((prev - 1) as TStep) : prev));
  }, []);

  const reset = useCallback(() => setCurrentStep(initialStep), [initialStep]);

  return { currentStep, setCurrentStep, goNext, goBack, reset };
}
