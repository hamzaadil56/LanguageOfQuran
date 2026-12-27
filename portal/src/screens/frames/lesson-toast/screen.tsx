import type { ScreenProps } from '../../../lib/types';
import { ActivityRenderer } from '../../../components/loq/lesson/ActivityRenderer';
import { LessonShell } from '../../../components/loq/lesson/LessonShell';
import { CompletionToast } from '../../../components/loq/CompletionToast';
import { getActivityFixture } from '../../fixtures/lesson';

export default function LessonToastScreen({ onHotspot }: ScreenProps) {
  const fixture = getActivityFixture('explore_collection');
  return (
    <LessonShell
      fixture={fixture}
      onExit={() => onHotspot('exit')}
      toast={
        <CompletionToast title="حروفِ ہجاء" xp="۱۰" hotspot="next" onClick={() => onHotspot('next')} />
      }
    >
      <ActivityRenderer fixture={fixture} submitVisible={false} />
    </LessonShell>
  );
}
