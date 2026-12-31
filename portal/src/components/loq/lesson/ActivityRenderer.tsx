import type {
  ClassificationDemo,
  ComparisonDemo,
  DiagramDemo,
  ExplanationBlock,
  ExplanationDemo,
  ExploreCollectionDemo,
  FillBlankDemo,
  FillBlankPart,
  ImageQuestionDemo,
  ListeningDemo,
  LessonActivityType,
  LessonFixture,
  MatchingDemo,
  McqDemo,
  OptionDemo,
  OrderingDemo,
  ScenarioDemo,
  SpeakingDemo,
  WordSelectionDemo,
} from '../../../screens/fixtures/lesson';
import { toUrduDigits } from './labels';

export interface ActivityRendererProps {
  fixture: LessonFixture;
  disabled?: boolean;
  submitVisible?: boolean;
  onSubmit?: () => void;
  selectedOptionId?: string;
}

const SUBMIT_LABELS: Record<LessonActivityType, string> = {
  explanation: 'سمجھ گیا، آگے بڑھیں',
  explore_collection: 'دیکھ لیا، آگے بڑھیں',
  mcq: 'جواب دیں',
  classification: 'جواب دیں',
  matching: 'جواب دیں',
  listening: 'جواب دیں',
  speaking: 'جواب جمع کریں',
  fill_blank: 'جواب دیں',
  ordering: 'جواب دیں',
  diagram: 'دیکھ لیا، آگے بڑھیں',
  image_question: 'جواب دیں',
  word_selection: 'جواب دیں',
  comparison: 'دیکھ لیا، آگے بڑھیں',
  scenario: 'جواب دیں',
};

export function ActivityRenderer({
  fixture,
  disabled = false,
  submitVisible = true,
  onSubmit,
  selectedOptionId,
}: ActivityRendererProps) {
  const { type, demo } = fixture.activity;
  return (
    <div className="flex flex-col gap-4">
      <div className={disabled ? 'opacity-70' : undefined}>
        <ActivityBody type={type} demo={demo} selectedOptionId={selectedOptionId} />
      </div>
      {submitVisible ? <SubmitButton label={SUBMIT_LABELS[type]} disabled={disabled} onSubmit={onSubmit} /> : null}
    </div>
  );
}

function ActivityBody({
  type,
  demo,
  selectedOptionId,
}: {
  type: LessonActivityType;
  demo: Record<string, unknown>;
  selectedOptionId?: string;
}) {
  switch (type) {
    case 'explanation':
      return <ExplanationBody demo={demo as unknown as ExplanationDemo} />;
    case 'explore_collection':
      return <ExploreCollectionBody demo={demo as unknown as ExploreCollectionDemo} />;
    case 'mcq':
      return <McqBody demo={demo as unknown as McqDemo} selectedOptionId={selectedOptionId} />;
    case 'classification':
      return <ClassificationBody demo={demo as unknown as ClassificationDemo} />;
    case 'matching':
      return <MatchingBody demo={demo as unknown as MatchingDemo} />;
    case 'listening':
      return <ListeningBody demo={demo as unknown as ListeningDemo} selectedOptionId={selectedOptionId} />;
    case 'ordering':
      return <OrderingBody demo={demo as unknown as OrderingDemo} />;
    case 'word_selection':
      return <WordSelectionBody demo={demo as unknown as WordSelectionDemo} />;
    case 'speaking':
      return <SpeakingBody demo={demo as unknown as SpeakingDemo} selectedOptionId={selectedOptionId} />;
    case 'fill_blank':
      return <FillBlankBody demo={demo as unknown as FillBlankDemo} />;
    case 'diagram':
      return <DiagramBody demo={demo as unknown as DiagramDemo} />;
    case 'image_question':
      return (
        <ImageQuestionBody demo={demo as unknown as ImageQuestionDemo} selectedOptionId={selectedOptionId} />
      );
    case 'comparison':
      return <ComparisonBody demo={demo as unknown as ComparisonDemo} />;
    case 'scenario':
      return <ScenarioBody demo={demo as unknown as ScenarioDemo} selectedOptionId={selectedOptionId} />;
  }
}

function SubmitButton({ label, disabled, onSubmit }: { label: string; disabled: boolean; onSubmit?: () => void }) {
  return (
    <button
      type="button"
      data-hotspot={onSubmit ? 'submit' : undefined}
      onClick={() => onSubmit?.()}
      disabled={disabled}
      className="flex min-h-[52px] w-full flex-row items-center justify-center rounded-lg bg-accent px-4 font-arabic text-16 font-semibold leading-arabic text-on-accent shadow-sm transition active:scale-[0.988] disabled:cursor-not-allowed disabled:bg-muted disabled:shadow-none"
    >
      {label}
    </button>
  );
}

function ExplanationBody({ demo }: { demo: ExplanationDemo }) {
  return (
    <div className="flex flex-col gap-3">
      {demo.blocks.map((block, index) => (
        <RichBlock key={index} block={block} />
      ))}
    </div>
  );
}

function RichBlock({ block }: { block: ExplanationBlock }) {
  switch (block.type) {
    case 'heading':
      return <h3 className="font-arabic text-22 font-bold leading-arabic text-start text-on-canvas">{block.text}</h3>;
    case 'paragraph':
      return <p className="font-arabic text-16 leading-arabic text-start text-on-canvas">{block.text}</p>;
    case 'bullet_list':
      return (
        <ul className="flex flex-col gap-2">
          {block.items.map(item => (
            <li key={item} className="flex flex-row items-start gap-2">
              <span aria-hidden="true" className="font-sans text-18 font-bold leading-arabic text-accent">
                •
              </span>
              <span className="font-arabic text-16 leading-arabic text-start text-on-canvas">{item}</span>
            </li>
          ))}
        </ul>
      );
    case 'callout':
      return (
        <div
          className={[
            'rounded-lg border-s-4 p-3',
            block.tone === 'warning' ? 'border-wrong bg-wrong-soft' : '',
            block.tone === 'success' ? 'border-correct bg-correct-soft' : '',
            block.tone === 'info' ? 'border-accent bg-accent-soft' : '',
          ].join(' ')}
        >
          <p className="font-arabic-label text-15 font-semibold leading-arabic text-start text-on-canvas">{block.text}</p>
        </div>
      );
    case 'example':
      return (
        <div className="flex flex-col items-center gap-1 rounded-lg border border-canvas-border bg-canvas-surface-strong p-4">
          <p className="text-center font-arabic text-28 font-bold leading-arabic text-on-canvas">{block.arabic}</p>
          {block.translation ? (
            <p className="text-center font-arabic text-14 leading-arabic text-on-canvas-muted">{block.translation}</p>
          ) : null}
        </div>
      );
  }
}

function ExploreCollectionBody({ demo }: { demo: ExploreCollectionDemo }) {
  const selected = demo.items.find(item => item.id === demo.selectedId);
  return (
    <div className="flex flex-col gap-4">
      <p className="font-arabic-label text-13 leading-body text-start text-on-canvas-muted">{demo.caption}</p>
      {selected ? (
        <div className="flex flex-row items-center gap-4 rounded-lg bg-canvas-surface-strong p-3">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-accent-soft font-arabic text-32 font-bold leading-arabic text-on-canvas">
            {selected.glyph}
          </span>
          <span className="font-arabic text-18 font-bold leading-arabic text-start text-on-canvas">{selected.name}</span>
        </div>
      ) : null}
      <div className="grid grid-cols-7 gap-2">
        {demo.items.map(item => {
          const active = item.id === demo.selectedId;
          return (
            <span
              key={item.id}
              className={[
                'flex aspect-square items-center justify-center rounded-md border font-arabic text-22 font-bold leading-arabic text-on-canvas',
                active ? 'border-accent bg-accent-soft' : 'border-canvas-border bg-canvas',
              ].join(' ')}
            >
              {item.glyph}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function McqBody({ demo, selectedOptionId }: { demo: McqDemo; selectedOptionId?: string }) {
  const selected = selectedOptionId ?? demo.selectedOptionId;
  return (
    <div className="flex flex-col gap-3">
      {demo.options.map((option, index) => (
        <OptionRow key={option.id} option={option} index={index} selected={option.id === selected} />
      ))}
    </div>
  );
}

function OptionRow({ option, index, selected }: { option: OptionDemo; index: number; selected: boolean }) {
  return (
    <div
      className={[
        'flex flex-row items-center gap-3 rounded-xl border-2 p-3',
        selected ? 'border-accent bg-accent-soft' : 'border-canvas-border bg-canvas-surface',
      ].join(' ')}
    >
      <span
        className={[
          'flex size-9 shrink-0 items-center justify-center rounded-full font-arabic-label text-14 font-bold',
          selected ? 'bg-accent text-on-accent' : 'bg-canvas-surface-strong text-on-canvas-muted',
        ].join(' ')}
      >
        {selected ? <CheckIcon /> : toUrduDigits(index + 1)}
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start">
        {option.arabic ? (
          <span className="font-arabic text-24 font-bold leading-arabic text-on-canvas">{option.arabic}</span>
        ) : (
          <span className="font-arabic text-16 leading-arabic text-on-canvas">{option.label}</span>
        )}
      </span>
    </div>
  );
}

function ClassificationBody({ demo }: { demo: ClassificationDemo }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="font-arabic-label text-13 leading-body text-start text-on-canvas-muted">
        ہر چیز کو درست خانے میں رکھیں۔
      </p>
      {demo.items.map(item => (
        <div key={item.id} className="flex flex-col gap-3 rounded-lg border border-canvas-border bg-canvas p-3">
          <span className="text-center font-arabic text-22 font-bold leading-arabic text-on-canvas">{item.text}</span>
          <div className="flex flex-row flex-wrap gap-2">
            {demo.categories.map(category => {
              const active = demo.answers[item.id] === category.id;
              return (
                <span
                  key={category.id}
                  className={[
                    'rounded-full border-2 px-3 py-1 font-arabic text-13 font-semibold leading-arabic',
                    active
                      ? 'border-accent bg-accent text-on-accent'
                      : 'border-canvas-border bg-canvas-surface-strong text-on-canvas',
                  ].join(' ')}
                >
                  {category.label}
                </span>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function MatchingBody({ demo }: { demo: MatchingDemo }) {
  const matchedRightIds = new Set(Object.values(demo.matches));
  return (
    <div className="flex flex-col gap-3">
      <p className="font-arabic-label text-13 leading-body text-start text-on-canvas-muted">
        بائیں طرف کی چیز چنیں، پھر دائیں طرف اس کا جوڑا چنیں۔
      </p>
      <div className="flex flex-row items-start gap-3">
        <div className="flex flex-1 flex-col gap-2">
          {demo.left.map(entry => {
            const matched = Boolean(demo.matches[entry.id]);
            return (
              <div
                key={entry.id}
                className={[
                  'flex flex-col items-center gap-1 rounded-lg border-2 p-3',
                  matched ? 'border-correct-border bg-correct-soft' : 'border-canvas-border bg-canvas-surface',
                ].join(' ')}
              >
                <span className="font-arabic text-22 font-bold leading-arabic text-on-canvas">{entry.arabic}</span>
                {matched ? <CheckIcon /> : null}
              </div>
            );
          })}
        </div>
        <div className="flex flex-1 flex-col gap-2">
          {demo.right.map(entry => {
            const matched = matchedRightIds.has(entry.id);
            return (
              <div
                key={entry.id}
                className={[
                  'flex flex-col items-center gap-1 rounded-lg border-2 p-3',
                  matched ? 'border-correct-border bg-correct-soft' : 'border-canvas-border bg-canvas-surface',
                ].join(' ')}
              >
                <span className="font-arabic text-15 font-semibold leading-arabic text-on-canvas">{entry.text}</span>
                {entry.detail ? (
                  <span className="font-arabic-label text-12 leading-body text-on-canvas-muted">{entry.detail}</span>
                ) : null}
                {matched ? <CheckIcon /> : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ListeningBody({ demo, selectedOptionId }: { demo: ListeningDemo; selectedOptionId?: string }) {
  const selected = selectedOptionId ?? demo.selectedOptionId;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-row items-center gap-3 rounded-xl border border-canvas-border bg-canvas p-4">
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary"
        >
          <SpeakerIcon />
        </span>
        <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <span className="font-arabic text-16 font-bold leading-arabic text-on-canvas">آڈیو سنیں</span>
          <span className="font-arabic-label text-12 leading-body text-on-canvas-muted">
            {`${toUrduDigits(demo.replayLimit)} بار دوبارہ سن سکتے ہیں`}
          </span>
        </span>
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-canvas-surface-strong text-on-canvas"
        >
          <ReplayIcon />
        </span>
      </div>
      {demo.showTranscript && demo.transcript ? (
        <div className="flex flex-col items-start gap-1 rounded-lg bg-canvas-surface-strong p-3">
          <span className="font-arabic-label text-12 font-semibold leading-body text-on-canvas-muted">آڈیو کا متن</span>
          <span className="font-arabic text-22 font-semibold leading-arabic text-on-canvas">{demo.transcript}</span>
        </div>
      ) : (
        <p className="font-arabic-label text-13 leading-body text-start text-on-canvas-muted">
          آڈیو سن کر درست جواب منتخب کریں۔
        </p>
      )}
      <div className="flex flex-col gap-3">
        {demo.options.map((option, index) => (
          <OptionRow key={option.id} option={option} index={index} selected={option.id === selected} />
        ))}
      </div>
    </div>
  );
}

function OrderingBody({ demo }: { demo: OrderingDemo }) {
  const itemsById = new Map(demo.items.map(item => [item.id, item]));
  return (
    <div className="flex flex-col gap-3">
      <p className="font-arabic-label text-13 leading-body text-start text-on-canvas-muted">
        ترتیب درست کرنے کے لیے تیر کے نشان استعمال کریں۔
      </p>
      {demo.order.map((id, index) => {
        const entry = itemsById.get(id);
        if (!entry) {
          return null;
        }
        return (
          <div
            key={id}
            className="flex flex-row items-center gap-2 rounded-lg border border-canvas-border bg-canvas p-2"
          >
            <span className="flex size-7 shrink-0 items-center justify-center font-arabic-label text-13 font-bold text-on-canvas-muted">
              {toUrduDigits(index + 1)}
            </span>
            <span className="flex-1 font-arabic text-22 font-bold leading-arabic text-start text-on-canvas">
              {entry.arabic}
            </span>
            <span
              aria-hidden="true"
              className={[
                'flex size-9 shrink-0 items-center justify-center rounded-md bg-canvas-surface-strong text-on-canvas',
                index === 0 ? 'opacity-35' : '',
              ].join(' ')}
            >
              <ArrowIcon direction="up" />
            </span>
            <span
              aria-hidden="true"
              className={[
                'flex size-9 shrink-0 items-center justify-center rounded-md bg-canvas-surface-strong text-on-canvas',
                index === demo.order.length - 1 ? 'opacity-35' : '',
              ].join(' ')}
            >
              <ArrowIcon direction="down" />
            </span>
          </div>
        );
      })}
    </div>
  );
}

function WordSelectionBody({ demo }: { demo: WordSelectionDemo }) {
  return (
    <div className="flex flex-row flex-wrap gap-2">
      {demo.tokens.map(token => {
        const active = demo.selectedTokenIds.includes(token.id);
        return (
          <span
            key={token.id}
            className={[
              'rounded-md border-2 px-3 py-2 font-arabic text-22 font-bold leading-arabic text-on-canvas',
              active ? 'border-accent bg-accent-soft' : 'border-canvas-border bg-canvas-surface',
            ].join(' ')}
          >
            {token.text}
          </span>
        );
      })}
    </div>
  );
}

function SpeakingBody({ demo, selectedOptionId }: { demo: SpeakingDemo; selectedOptionId?: string }) {
  const selected = selectedOptionId ?? demo.selectedOptionId;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-2 rounded-xl bg-brand p-4">
        <span className="font-arabic-label text-13 font-semibold leading-body text-on-primary-muted">
          یہ آواز دہرائیں
        </span>
        <span className="font-arabic text-36 font-bold leading-arabic text-on-primary">{demo.targetText}</span>
        <span className="font-sans text-14 leading-body text-on-primary-muted">{demo.transliteration}</span>
        <span className="font-arabic-label text-12 leading-body text-on-primary-muted">{demo.note}</span>
      </div>
      <div className="flex min-h-[52px] flex-row items-center justify-center gap-2 rounded-lg border-2 border-accent bg-accent-soft px-4 font-arabic text-16 font-semibold leading-arabic text-on-canvas">
        <MicIcon />
        <span>ریکارڈ کریں</span>
      </div>
      <div className="flex flex-col gap-3">
        <span className="font-arabic-label text-13 font-semibold leading-body text-on-canvas-muted">
          آپ نے کتنا اچھا پڑھا؟
        </span>
        {demo.options.map((option, index) => (
          <OptionRow key={option.id} option={option} index={index} selected={option.id === selected} />
        ))}
      </div>
    </div>
  );
}

function FillBlankBody({ demo }: { demo: FillBlankDemo }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="font-arabic text-18 leading-arabic text-start text-on-canvas">
        {demo.parts.map((part, index) => (
          <FillBlankPartView key={index} part={part} />
        ))}
      </p>
      <div className="flex flex-row flex-wrap gap-2">
        {demo.wordBank.map(word => (
          <span
            key={word}
            className="rounded-md border-2 border-canvas-border bg-canvas-surface px-3 py-2 font-arabic text-22 font-bold leading-arabic text-on-canvas"
          >
            {word}
          </span>
        ))}
      </div>
    </div>
  );
}

function FillBlankPartView({ part }: { part: FillBlankPart }) {
  if (part.type === 'text') {
    return <span>{part.text}</span>;
  }
  return (
    <span className="mx-1 inline-block h-9 w-12 rounded-md border-2 border-dashed border-accent bg-accent-soft align-middle" />
  );
}

function DiagramBody({ demo }: { demo: DiagramDemo }) {
  const categories = demo.nodes.filter(node => !node.parentId);
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-canvas-border bg-canvas p-3">
      {categories.map(category => {
        const children = demo.nodes.filter(node => node.parentId === category.id);
        return (
          <div key={category.id} className="flex flex-col items-start gap-2">
            <span className="rounded-md bg-brand px-3 py-2 font-arabic text-15 font-bold leading-arabic text-on-primary">
              {category.label}
            </span>
            <div className="flex flex-row flex-wrap gap-2 border-s-2 border-accent ps-3">
              {children.map(child => (
                <span
                  key={child.id}
                  className="rounded-md border border-canvas-border bg-canvas-surface px-3 py-1 font-arabic text-18 font-bold leading-arabic text-on-canvas"
                >
                  {child.label}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ImageQuestionBody({ demo, selectedOptionId }: { demo: ImageQuestionDemo; selectedOptionId?: string }) {
  const selected = selectedOptionId ?? demo.selectedOptionId;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-2 rounded-lg bg-canvas-surface-strong p-4">
        <svg width="120" height="84" viewBox="0 0 120 84" fill="none" aria-hidden="true" className="text-brand">
          <rect x="14" y="20" width="92" height="50" rx="8" stroke="currentColor" strokeWidth="3" />
          <path d="M60 22v46" stroke="currentColor" strokeWidth="3" />
          <circle cx="60" cy="10" r="6" fill="currentColor" className="text-accent" />
          <path d="M26 36h22M26 48h22M72 36h22M72 48h22" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <span className="font-arabic-label text-13 font-semibold leading-body text-on-canvas-muted">{demo.caption}</span>
      </div>
      <div className="flex flex-col gap-3">
        {demo.options.map((option, index) => (
          <OptionRow key={option.id} option={option} index={index} selected={option.id === selected} />
        ))}
      </div>
    </div>
  );
}

function ComparisonBody({ demo }: { demo: ComparisonDemo }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-row items-stretch gap-3">
        {demo.columns.map(column => (
          <div
            key={column.arabic}
            className="flex flex-1 flex-col items-center gap-2 rounded-lg border border-canvas-border bg-canvas p-3"
          >
            <span className="font-arabic text-36 font-bold leading-arabic text-on-canvas">{column.arabic}</span>
            <span className="font-arabic text-16 font-semibold leading-arabic text-on-canvas">{column.name}</span>
            <span className="font-arabic-label text-12 leading-body text-on-canvas-muted">{column.detail}</span>
          </div>
        ))}
      </div>
      <p className="font-arabic-label text-13 leading-body text-start text-on-canvas-muted">{demo.footnote}</p>
    </div>
  );
}

function ScenarioBody({ demo, selectedOptionId }: { demo: ScenarioDemo; selectedOptionId?: string }) {
  const selected = selectedOptionId ?? demo.selectedOptionId;
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg bg-canvas-surface-strong p-3">
        <p className="text-center font-arabic text-22 font-bold leading-arabic text-on-canvas">{demo.passage}</p>
      </div>
      <div className="rounded-lg border-s-4 border-accent bg-accent-soft p-3">
        <p className="font-arabic text-16 leading-arabic text-start text-on-canvas">{demo.scenario}</p>
      </div>
      <div className="flex flex-col gap-3">
        {demo.options.map((option, index) => (
          <OptionRow key={option.id} option={option} index={index} selected={option.id === selected} />
        ))}
      </div>
    </div>
  );
}

function MicIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );
}

function ReplayIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M4 4v4h4" />
    </svg>
  );
}

function ArrowIcon({ direction }: { direction: 'up' | 'down' }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === 'up' ? <path d="M12 19V5M6 11l6-6 6 6" /> : <path d="M12 5v14M6 13l6 6 6-6" />}
    </svg>
  );
}
