import type { ScreenProps } from '../../../lib/types';
import { questionById, onboardingContent } from '../../fixtures/onboarding';
import { PrimaryButton } from '../../../components/loq/PrimaryButton';
import { ProgressHeader } from '../../../components/loq/ProgressHeader';
import { ScreenFooter } from '../../../components/loq/ScreenFooter';

const question = questionById('age');

export default function QuestionAgeScreen({ onHotspot }: ScreenProps) {
  return (
    <div dir="rtl" className="flex min-h-full flex-col bg-background text-foreground">
      <ProgressHeader
        title="آئیے آپ کو جانیں"
        stepLabel="قدم ۴ از ۹"
        progress={3 / 8}
        onBack={() => onHotspot('back')}
      />
      <div className="flex-1 px-4 pb-6 pt-5">
        <h3 className="font-arabic text-26 font-bold leading-arabic text-primary">{question.title}</h3>
        <p className="mb-5 mt-1 font-arabic text-14 leading-arabic text-neutral-500">{question.hint}</p>
        <input
          readOnly
          inputMode="numeric"
          value={onboardingContent.demo.age}
          placeholder={question.placeholder}
          aria-label={question.title}
          className="min-h-[56px] w-full rounded-md border-[1.5px] border-border bg-background px-4 text-start font-arabic text-16 leading-arabic text-primary"
        />
      </div>
      <ScreenFooter>
        <PrimaryButton label="اگلا سوال" hotspot="continue" onClick={() => onHotspot('continue')} />
      </ScreenFooter>
    </div>
  );
}
