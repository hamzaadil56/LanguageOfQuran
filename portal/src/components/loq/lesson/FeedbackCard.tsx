interface FeedbackCardProps {
  kind: 'correct' | 'incorrect';
  title?: string;
  message?: string;
  explanation?: string;
  reveal?: string[];
}

const DEFAULT_TITLES: Record<FeedbackCardProps['kind'], string> = {
  correct: 'بہت خوب! درست جواب',
  incorrect: 'دوبارہ کوشش کریں',
};

export function FeedbackCard({ kind, title, message, explanation, reveal = [] }: FeedbackCardProps) {
  const correct = kind === 'correct';
  return (
    <div
      className={[
        'flex flex-col items-start gap-2 rounded-xl border p-4',
        correct ? 'border-correct-border bg-correct-soft' : 'border-wrong-border bg-wrong-soft',
      ].join(' ')}
    >
      <h3 className={`font-arabic text-18 font-bold leading-arabic ${correct ? 'text-correct' : 'text-wrong'}`}>
        {title ?? DEFAULT_TITLES[kind]}
      </h3>
      {message ? <p className="font-arabic text-16 leading-arabic text-start text-on-canvas">{message}</p> : null}
      {explanation ? (
        <p className="font-arabic-label text-14 leading-body text-start text-on-canvas-muted">{explanation}</p>
      ) : null}
      {reveal.length > 0 ? (
        <div className="flex w-full flex-col items-start gap-1 rounded-lg bg-canvas-surface-strong p-3">
          <span className="font-arabic-label text-12 font-semibold leading-body text-on-canvas-muted">درست جواب</span>
          {reveal.map(line => (
            <span key={line} className="font-arabic text-16 font-semibold leading-arabic text-on-canvas">
              • {line}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
