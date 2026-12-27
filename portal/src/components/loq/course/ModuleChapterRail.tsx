import type { CourseChapter } from '../../../screens/fixtures/courseMap';
import { PadlockIcon } from './LearningPath';

interface ModuleChapterRailProps {
  chapters: CourseChapter[];
}

export function ModuleChapterRail({ chapters }: ModuleChapterRailProps) {
  return (
    <div className="flex flex-row gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
      {chapters.map((chapter) => {
        const locked = chapter.status === 'locked';
        const completed = chapter.status === 'completed';

        return (
          <div
            key={chapter.id}
            className={[
              'flex min-w-36 shrink-0 flex-row items-center gap-2 rounded-lg border px-3 py-2',
              chapter.selected ? 'border-accent-border bg-accent-soft-strong' : 'border-canvas-border bg-canvas-surface',
              completed && !chapter.selected ? 'border-correct-border' : '',
              locked ? 'bg-canvas-surface-strong opacity-60' : '',
            ].join(' ')}
          >
            <span
              className={[
                'flex size-8 shrink-0 items-center justify-center rounded-full',
                chapter.selected ? 'bg-accent' : locked ? 'bg-node-locked-face' : 'bg-canvas-surface-strong',
              ].join(' ')}
            >
              <span
                aria-hidden="true"
                className={[
                  'font-arabic text-16 font-bold leading-arabic',
                  chapter.selected ? 'text-on-accent' : locked ? 'text-node-locked-glyph' : 'text-on-canvas',
                ].join(' ')}
              >
                {chapter.symbol}
              </span>
            </span>

            <div className="flex min-w-0 flex-1 flex-col items-start">
              <span className="flex flex-row items-center gap-1">
                <span className="truncate font-arabic-label text-13 font-bold leading-body text-on-canvas">
                  {chapter.title}
                </span>
                {completed && (
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="shrink-0 text-correct"
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                )}
              </span>
              {locked ? (
                <PadlockIcon size={14} className="text-on-canvas-muted" />
              ) : (
                <span className="truncate font-arabic-label text-12 leading-body text-on-canvas-muted">
                  {chapter.progressLabel}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
