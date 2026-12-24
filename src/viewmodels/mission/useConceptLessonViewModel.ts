import { useEffect, useState } from 'react';
import type {
  AudioKey,
  ConceptStationDefinition,
  GateQuestion,
} from '../../models/mission';
import { toUrduDigits } from '../../shared/utils/numerals';
import { getPreviewAudioKey } from './missionPresentation';

export type ConceptFlowStep =
  | { kind: 'intro' }
  | { kind: 'explore' }
  | { kind: 'practice'; question: GateQuestion };

interface ConceptLessonViewModelParams {
  station: ConceptStationDefinition;
  onComplete: () => void;
  onExit: () => void;
}

export function useConceptLessonViewModel({
  station,
  onComplete,
  onExit,
}: ConceptLessonViewModelParams) {
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setStepIndex(0);
    setSelectedOptionId(null);
    setSubmitted(false);
  }, [station.id]);

  const steps: ConceptFlowStep[] = [
    { kind: 'intro' },
    { kind: 'explore' },
    ...station.practice.map(question => ({
      kind: 'practice' as const,
      question,
    })),
  ];
  const step = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;
  const introAudio: AudioKey | null = getPreviewAudioKey(station);

  const goNext = () => {
    if (isLastStep) {
      onComplete();
      return;
    }
    setStepIndex(index => index + 1);
    setSelectedOptionId(null);
    setSubmitted(false);
  };

  const mode =
    step.kind === 'intro'
      ? 'تعارف'
      : step.kind === 'explore'
      ? 'سیکھیں'
      : 'مشق';

  let buttonLabel = 'آگے بڑھیں';
  let buttonDisabled = false;

  if (step.kind === 'explore') {
    buttonLabel = 'مشق شروع کریں';
  } else if (step.kind === 'practice' && !submitted) {
    buttonLabel = 'جواب دیں';
    buttonDisabled = !selectedOptionId;
  } else if (step.kind === 'practice') {
    const answerWasWrong = selectedOptionId !== step.question.correctOptionId;
    buttonLabel = answerWasWrong
      ? 'سمجھ گیا'
      : isLastStep
      ? 'موضوع مکمل کریں'
      : 'اگلا';
  }

  const primaryAction = () => {
    if (step.kind === 'practice' && !submitted) {
      if (selectedOptionId) {
        setSubmitted(true);
      }
      return;
    }
    goNext();
  };

  return {
    step,
    stepIndex,
    stepsCount: steps.length,
    stepLabel: `${mode} · ${toUrduDigits(stepIndex + 1)} از ${toUrduDigits(
      steps.length,
    )}`,
    progress: (stepIndex + 1) / steps.length,
    introAudio,
    selectedOptionId,
    submitted,
    primaryButton: {
      label: buttonLabel,
      disabled: buttonDisabled,
      onPress: primaryAction,
    },
    actions: {
      selectOption: (optionId: string) => {
        if (!submitted) {
          setSelectedOptionId(optionId);
        }
      },
      exit: onExit,
    },
  };
}
