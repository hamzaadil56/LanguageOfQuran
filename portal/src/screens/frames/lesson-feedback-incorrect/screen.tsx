import type { ScreenProps } from '../../../lib/types';
import { ActivityRenderer } from '../../../components/loq/lesson/ActivityRenderer';
import { FeedbackCard } from '../../../components/loq/lesson/FeedbackCard';
import { LessonShell } from '../../../components/loq/lesson/LessonShell';
import { PrimaryButton } from '../../../components/loq/PrimaryButton';
import { getActivityFixture } from '../../fixtures/lesson';

export default function FeedbackIncorrectScreen({ onHotspot }: ScreenProps) {
  const fixture = getActivityFixture('mcq');
  return (
    <LessonShell fixture={fixture} onExit={() => onHotspot('exit')}>
      <div className="flex flex-col gap-4">
        <ActivityRenderer fixture={fixture} disabled selectedOptionId="harakat" submitVisible={false} />
        <FeedbackCard
          kind="incorrect"
          title="دوبارہ کوشش کریں"
          message="ذرا غور کریں: بنیادی حیثیت حروفِ ہجاء کو حاصل ہے۔"
          explanation="حرکات حروف پر لگتی ہیں، خود بنیاد نہیں۔"
          reveal={['حروفِ ہجاء']}
        />
        <PrimaryButton label="پھر کوشش کریں" hotspot="retry" onClick={() => onHotspot('retry')} className="w-full" />
      </div>
    </LessonShell>
  );
}
