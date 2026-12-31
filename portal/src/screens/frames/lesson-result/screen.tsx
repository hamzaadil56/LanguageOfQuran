import type { ScreenProps } from '../../../lib/types';
import { PrimaryButton } from '../../../components/loq/PrimaryButton';
import { ProgressHeader } from '../../../components/loq/ProgressHeader';

const MASTERY_ROWS = [
  { id: 'letters', title: 'حروفِ ہجاء', value: '۱۰۰%', level: 'ماہر', width: 'w-full' },
  { id: 'harakat', title: 'حرکات', value: '۸۰%', level: 'مستحکم', width: 'w-4/5' },
];

export default function LessonResultScreen({ onHotspot }: ScreenProps) {
  return (
    <div dir="rtl" className="flex h-full flex-col bg-canvas text-on-canvas">
      <ProgressHeader title="حروفِ ہجاء اور بنیادی حرکات" stepLabel="۵ / ۵" progress={1} />
      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4">
        <div className="flex flex-col gap-4">
          <div className="relative flex flex-col items-center gap-2 overflow-hidden rounded-xl bg-brand p-6">
            <span aria-hidden="true" className="absolute start-[18%] top-8 h-5 w-2.5 rotate-[25deg] rounded-full bg-accent" />
            <span
              aria-hidden="true"
              className="absolute end-[18%] top-12 h-[18px] w-2.5 -rotate-[30deg] rounded-full bg-on-primary-muted"
            />
            <span aria-hidden="true" className="absolute end-[26%] top-5 size-2.5 rounded-full bg-accent" />
            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
              className="text-accent"
            >
              <polygon points="12,2 15,9 22,9.5 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9.5 9,9" />
            </svg>
            <h3 className="font-arabic text-24 font-bold leading-arabic text-on-primary">مبارک ہو!</h3>
            <p className="text-center font-arabic text-14 leading-arabic text-on-primary-muted">
              آپ نے حروفِ ہجاء اور بنیادی حرکات سیکھ لیے۔
            </p>
            <div className="mt-2 flex flex-row flex-wrap justify-center gap-2">
              <span className="rounded-full bg-on-primary-subtle px-3 py-1 font-arabic-label text-13 font-bold leading-body text-on-primary">
                ۱۰۰%
              </span>
              <span className="rounded-full bg-accent px-3 py-1 font-arabic-label text-13 font-bold leading-body text-on-accent">
                ۵ / ۵ درست
              </span>
              <span className="rounded-full bg-accent px-3 py-1 font-arabic-label text-13 font-bold leading-body text-on-accent">
                +۴۵ XP
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-xl border border-canvas-border bg-canvas-surface p-4">
            <h3 className="font-arabic text-18 font-bold leading-arabic text-on-canvas">تصورات میں مہارت</h3>
            {MASTERY_ROWS.map(row => (
              <div key={row.id} className="flex flex-col gap-2">
                <div className="flex flex-row items-center justify-between gap-2">
                  <span className="font-arabic text-16 font-semibold leading-arabic text-on-canvas">{row.title}</span>
                  <span className="font-arabic-label text-13 font-bold leading-body text-on-canvas">{row.value}</span>
                </div>
                <div className="flex h-2 justify-start overflow-hidden rounded-full bg-canvas-surface-strong">
                  <div className={`h-full rounded-full bg-accent ${row.width}`} />
                </div>
                <span className="font-arabic-label text-12 leading-body text-on-canvas-muted">{row.level}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <PrimaryButton label="دوبارہ کوشش کریں" hotspot="restart" onClick={() => onHotspot('restart')} className="w-full" />
            <button
              type="button"
              data-hotspot="exit"
              onClick={() => onHotspot('exit')}
              className="flex min-h-[54px] flex-row items-center justify-center rounded-lg border-2 border-brand px-5 font-arabic text-16 font-semibold leading-arabic text-brand transition active:scale-[0.988]"
            >
              کورس پر واپس
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
