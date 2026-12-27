import type { ScreenProps } from '../../../lib/types';
import { PrimaryButton } from '../../../components/loq/PrimaryButton';

const DUA_WORDS = ['رَبِّ', 'يَسِّرْ', 'وَلَا', 'تُعَسِّرْ'];

export default function DuaScreen({ onHotspot }: ScreenProps) {
  return (
    <div dir="rtl" className="relative flex min-h-full flex-col overflow-hidden bg-brand px-4 text-on-primary">
      <span aria-hidden="true" className="absolute -left-[110px] -top-[100px] size-[260px] rounded-full bg-on-primary-subtle" />
      <span aria-hidden="true" className="absolute -bottom-20 -right-[90px] size-[220px] rounded-full bg-accent-soft" />
      <span aria-hidden="true" className="absolute left-1/2 top-[72px] size-[5px] -translate-x-1/2 rounded-full bg-accent" />
      <div className="relative flex flex-1 flex-col items-center justify-center">
        <p className="mb-4 text-center font-arabic-label text-13 font-semibold leading-body text-on-primary-muted">
          آپ کے سفر کی شروعات سے پہلے
        </p>
        <div className="flex w-full flex-col items-center rounded-xl bg-background px-5 py-8 shadow-md">
          <span aria-hidden="true" className="mb-5 h-[3px] w-[42px] rounded-full bg-accent" />
          <div className="flex flex-row flex-wrap items-center justify-center gap-3">
            {DUA_WORDS.map((word) => (
              <span key={word} className="text-center font-arabic text-36 font-bold leading-arabic text-primary">
                {word}
              </span>
            ))}
          </div>
          <p className="mt-4 text-center font-arabic text-15 leading-arabic text-neutral-700">
            اے میرے رب! میرے لیے آسان فرما اور مشکل نہ بنا
          </p>
          <p className="mt-3 text-center font-arabic text-18 font-bold leading-arabic text-accent">آمین</p>
        </div>
        <p className="mt-5 text-center font-arabic-label text-13 leading-body text-on-primary-muted">
          استاد آپ کے ساتھ ہیں — چلیں آپ کا سفر دیکھیں
        </p>
      </div>
      <div className="relative pb-8 pt-4">
        <PrimaryButton label="آگے بڑھیں" hotspot="continue" onClick={() => onHotspot('continue')} className="w-full" />
      </div>
    </div>
  );
}
