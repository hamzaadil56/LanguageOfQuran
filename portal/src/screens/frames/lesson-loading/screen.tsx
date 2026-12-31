import type { ScreenProps } from '../../../lib/types';
import { ProgressHeader } from '../../../components/loq/ProgressHeader';

export default function LessonLoadingScreen({ onHotspot }: ScreenProps) {
  return (
    <div dir="rtl" className="flex h-full flex-col bg-canvas text-on-canvas">
      <ProgressHeader
        title="حروفِ ہجاء اور بنیادی حرکات"
        stepLabel=""
        progress={0}
        onBack={() => onHotspot('exit')}
        backHotspot="exit"
      />
      <div role="status" className="flex flex-1 flex-col items-center justify-center gap-3 p-6">
        <span
          aria-hidden="true"
          className="size-10 animate-spin rounded-full border-4 border-accent-soft-strong border-t-brand motion-reduce:animate-none"
        />
        <p className="text-center font-arabic text-16 font-semibold leading-arabic text-on-canvas">سبق کھل رہا ہے…</p>
      </div>
    </div>
  );
}
