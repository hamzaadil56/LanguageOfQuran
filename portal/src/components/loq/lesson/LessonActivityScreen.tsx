import type { ScreenProps } from '../../../lib/types';
import type { LessonFixture } from '../../../screens/fixtures/lesson';
import { ActivityRenderer } from './ActivityRenderer';
import { LessonShell } from './LessonShell';

interface LessonActivityScreenProps extends ScreenProps {
  fixture: LessonFixture;
}

export function LessonActivityScreen({ fixture, onHotspot }: LessonActivityScreenProps) {
  return (
    <LessonShell fixture={fixture} onExit={() => onHotspot('exit')}>
      <ActivityRenderer fixture={fixture} onSubmit={() => onHotspot('submit')} />
    </LessonShell>
  );
}
