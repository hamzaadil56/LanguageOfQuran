import type { ScreenProps } from '../../../lib/types';
import { ActivityRenderer } from '../../../components/loq/lesson/ActivityRenderer';
import { FeedbackCard } from '../../../components/loq/lesson/FeedbackCard';
import { LessonShell } from '../../../components/loq/lesson/LessonShell';
import { PrimaryButton } from '../../../components/loq/PrimaryButton';
import { getActivityFixture } from '../../fixtures/lesson';

export default function FeedbackCorrectScreen({ onHotspot }: ScreenProps) {
  const fixture = getActivityFixture('mcq');
  return (
    <LessonShell fixture={fixture} onExit={() => onHotspot('exit')}>
      <div className="flex flex-col gap-4">
        <ActivityRenderer fixture={fixture} disabled selectedOptionId="letters" submitVisible={false} />
        <FeedbackCard
          kind="correct"
          message="درست! عربی زبان کی بنیاد حروفِ ہجاء ہیں۔"
          explanation="حرکات حروف پر لگ کر آواز بدلتی ہیں، اس لیے وہ بنیاد نہیں۔"
          reveal={['حروفِ ہجاء']}
        />
        <PrimaryButton label="اگلا سوال →" hotspot="next" onClick={() => onHotspot('next')} className="w-full" />
      </div>
    </LessonShell>
  );
}
