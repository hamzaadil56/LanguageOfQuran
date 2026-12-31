import type { ScreenProps } from '../../../lib/types';
import { questionById, onboardingContent } from '../../fixtures/onboarding';
import { ChoiceRow } from '../../../components/loq/ChoiceRow';
import { PrimaryButton } from '../../../components/loq/PrimaryButton';
import { ProgressHeader } from '../../../components/loq/ProgressHeader';
import { ScreenFooter } from '../../../components/loq/ScreenFooter';

const question = questionById('profession');

export default function QuestionProfessionScreen({ onHotspot }: ScreenProps) {
  return (
    <div dir="rtl" className="flex min-h-full flex-col bg-background text-foreground">
      <ProgressHeader
        title="آئیے آپ کو جانیں"
        stepLabel="قدم ۶ از ۹"
        progress={5 / 8}
        onBack={() => onHotspot('back')}
      />
      <div className="flex-1 px-4 pb-6 pt-5">
        <h3 className="font-arabic text-26 font-bold leading-arabic text-primary">{question.title}</h3>
        <p className="mb-5 mt-1 font-arabic text-14 leading-arabic text-neutral-500">{question.hint}</p>
        <div className="flex flex-col gap-3">
          {(question.choices ?? []).map((choice) => (
            <ChoiceRow
              key={choice.value}
              label={choice.label}
              selected={choice.value === onboardingContent.demo.profession}
            />
          ))}
        </div>
      </div>
      <ScreenFooter>
        <PrimaryButton label="اگلا سوال" hotspot="continue" onClick={() => onHotspot('continue')} />
      </ScreenFooter>
    </div>
  );
}
