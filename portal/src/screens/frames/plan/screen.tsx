import type { ScreenProps } from '../../../lib/types';
import { onboardingContent } from '../../fixtures/onboarding';
import { ChoiceRow } from '../../../components/loq/ChoiceRow';
import { PrimaryButton } from '../../../components/loq/PrimaryButton';
import { ProgressHeader } from '../../../components/loq/ProgressHeader';
import { ScreenFooter } from '../../../components/loq/ScreenFooter';

export default function PlanScreen({ onHotspot }: ScreenProps) {
  const { demo, encouragement, dailyMinuteOptions } = onboardingContent;

  return (
    <div dir="rtl" className="flex min-h-full flex-col bg-background text-foreground">
      <ProgressHeader
        title="آپ کا روزانہ کا معمول"
        stepLabel="قدم ۸ از ۹"
        progress={7 / 8}
        onBack={() => onHotspot('back')}
      />
      <div className="flex-1 px-4 pb-6 pt-5">
        <h3 className="font-arabic text-26 font-bold leading-arabic text-primary">آپ روزانہ کتنا وقت دے سکتے ہیں؟</h3>
        <p className="mb-5 mt-1 font-arabic text-14 leading-arabic text-neutral-500">
          تھوڑا وقت بھی مستقل مزاجی کے ساتھ بہترین نتائج دیتا ہے
        </p>
        <div className="flex flex-col gap-3">
          {dailyMinuteOptions.map((option) => (
            <ChoiceRow key={option.value} label={option.label} selected={option.minutes === demo.dailyMinutes} />
          ))}
        </div>
        <div className="mt-5 rounded-lg border border-accent-border bg-accent-soft p-4">
          <h4 className="font-arabic text-18 font-bold leading-arabic text-primary">{encouragement.title}</h4>
          <p className="mt-2 font-arabic text-14 leading-arabic text-neutral-700">{encouragement.body}</p>
        </div>
      </div>
      <ScreenFooter>
        <PrimaryButton label="یہی معمول ہے" hotspot="continue" onClick={() => onHotspot('continue')} />
      </ScreenFooter>
    </div>
  );
}
