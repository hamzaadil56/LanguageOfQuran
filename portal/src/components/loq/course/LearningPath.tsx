import type { CourseLesson, CourseLessonStatus, CourseTopic } from '../../../screens/fixtures/courseMap';
import { LessonSignboard } from './LessonSignboard';

const POSITION_FRACTIONS = [0.68, 0.34, 0.59, 0.36, 0.64, 0.38];
const NODE_DISC = 72;
const NODE_DEPTH = 12;
const ROW_HEIGHT = 140;
const NODE_TOP = 40;

interface LearningPathProps {
  topics: CourseTopic[];
  hotspot: string;
  onStart: () => void;
}

export function PadlockIcon({ size, className = '' }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path d="M10 14v-3.5a6 6 0 0 1 12 0V14" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <rect x="7" y="13" width="18" height="14" rx="3" fill="currentColor" />
    </svg>
  );
}

const NODE_PALETTE: Record<CourseLessonStatus, { face: string; side: string; glyph: string }> = {
  completed: { face: 'bg-node-completed-face', side: 'bg-node-completed-side', glyph: 'text-node-completed-glyph' },
  current: { face: 'bg-node-active-face', side: 'bg-node-active-side', glyph: 'text-node-active-glyph' },
  locked: { face: 'bg-node-locked-face', side: 'bg-node-locked-side', glyph: 'text-node-locked-glyph' },
};

function LevelNode({ status, icon }: { status: CourseLessonStatus; icon: string }) {
  const palette = NODE_PALETTE[status];
  const locked = status === 'locked';

  return (
    <div className="relative h-[84px] w-[72px]">
      <span aria-hidden="true" className={`absolute left-0 top-[12px] size-[72px] rounded-full ${palette.side}`} />
      <span
        className={`absolute left-0 top-0 flex size-[72px] items-center justify-center overflow-hidden rounded-full border-2 border-node-highlight ${palette.face}`}
      >
        {status === 'completed' && (
          <span
            aria-hidden="true"
            className="absolute -top-[17%] start-[57%] h-[134%] w-[22%] rotate-[34deg] rounded-full bg-node-sheen"
          />
        )}
        {locked ? (
          <PadlockIcon size={29} className={palette.glyph} />
        ) : (
          <span aria-hidden="true" className={`font-arabic text-32 font-bold leading-none ${palette.glyph}`}>
            {icon}
          </span>
        )}
      </span>
    </div>
  );
}

function PathConnector({ fromX, toX, completed }: { fromX: number; toX: number; completed: boolean }) {
  const x1 = fromX * 100;
  const x2 = toX * 100;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 80"
      preserveAspectRatio="none"
      className="absolute left-0 top-[100px] h-20 w-full overflow-visible"
    >
      <path
        d={`M${x1} 0 C${x1} 40 ${x2} 40 ${x2} 80`}
        fill="none"
        strokeWidth={6}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className={completed ? 'stroke-connector-completed' : 'stroke-connector-locked'}
      />
    </svg>
  );
}

function PathStep({
  lesson,
  x,
  isLast,
  nextX,
}: {
  lesson: CourseLesson;
  x: number;
  isLast: boolean;
  nextX: number;
}) {
  const labelOnLeft = x > 0.5;
  const completed = lesson.status === 'completed';
  const locked = lesson.status === 'locked';
  const current = lesson.status === 'current';

  return (
    <div className="relative" style={{ height: ROW_HEIGHT }}>
      {current && (
        <div
          className="absolute top-0 flex w-36 flex-col items-center rounded-md border border-accent bg-canvas-surface px-3 py-1 shadow-sm"
          style={{ left: `calc(${x * 100}% - 72px)` }}
        >
          <span className="font-arabic-label text-12 font-bold leading-body text-on-canvas">یہاں سے شروع کریں</span>
          <span aria-hidden="true" className="absolute -bottom-1.5 left-1/2 size-2.5 -translate-x-1/2 rotate-45 border-b border-r border-accent bg-canvas-surface" />
        </div>
      )}

      <div className="absolute top-10 z-10" style={{ left: `calc(${x * 100}% - ${NODE_DISC / 2}px)` }}>
        <LevelNode status={lesson.status} icon={lesson.icon} />
      </div>

      <div
        className="absolute top-10 flex w-[132px] flex-col items-start"
        style={
          labelOnLeft
            ? { right: `calc(${(1 - x) * 100}% + ${NODE_DISC / 2 + 12}px)` }
            : { left: `calc(${x * 100}% + ${NODE_DISC / 2 + 12}px)` }
        }
      >
        <span
          className={`font-arabic-label text-12 font-bold leading-body ${locked ? 'text-on-canvas-muted opacity-70' : 'text-accent'}`}
        >
          مرحلہ {lesson.numberLabel}
        </span>
        <span
          className={`mt-px font-arabic text-16 font-bold leading-arabic ${
            locked ? 'text-on-canvas-muted opacity-70' : completed ? 'text-on-canvas-muted' : 'text-on-canvas'
          }`}
        >
          {lesson.title}
        </span>
      </div>

      {!isLast && <PathConnector fromX={x} toX={nextX} completed={completed} />}
    </div>
  );
}

export function LearningPath({ topics, hotspot, onStart }: LearningPathProps) {
  return (
    <div className="mx-auto w-full pt-2">
      {topics.map((topic) => (
        <section key={topic.id} className="w-full">
          <div className="mx-4 mb-4 mt-1">
            <LessonSignboard
              title={topic.title}
              progressLabel={topic.progressLabel}
              hotspot={hotspot}
              onStart={onStart}
            />
          </div>
          {topic.lessons.map((lesson, index) => {
            const x = POSITION_FRACTIONS[index % POSITION_FRACTIONS.length];
            const nextX = POSITION_FRACTIONS[(index + 1) % POSITION_FRACTIONS.length];
            return (
              <PathStep
                key={lesson.id}
                lesson={lesson}
                x={x}
                nextX={nextX}
                isLast={index === topic.lessons.length - 1}
              />
            );
          })}
        </section>
      ))}
    </div>
  );
}
