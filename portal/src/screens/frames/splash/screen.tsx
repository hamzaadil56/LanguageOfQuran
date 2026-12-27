import type { ScreenProps } from '../../../lib/types';
import { LogoMark } from '../../../components/loq/LogoMark';

export default function SplashScreen({ onHotspot }: ScreenProps) {
  return (
    <div dir="rtl" className="relative flex min-h-full flex-col overflow-hidden bg-brand text-on-primary">
      <span aria-hidden="true" className="absolute -right-[100px] -top-[110px] size-[260px] rounded-full bg-on-primary-subtle" />
      <span aria-hidden="true" className="absolute -bottom-[70px] -left-20 size-[180px] rounded-full bg-accent-soft" />
      <button
        type="button"
        data-hotspot="continue"
        aria-label="آگے بڑھیں"
        onClick={() => onHotspot('continue')}
        className="relative flex w-full flex-1 flex-col items-center justify-center px-6 py-8 text-center"
      >
        <LogoMark />
        <span className="mt-5 font-arabic text-32 font-bold leading-arabic text-on-primary">زبانِ قرآن</span>
        <span className="mt-1 font-sans text-13 font-semibold leading-body tracking-[2px] text-on-primary-muted">
          Language of Quran
        </span>
        <span className="absolute bottom-8 font-arabic-label text-13 font-semibold leading-body text-on-primary-muted">
          قرآن کی زبان سیکھیں
        </span>
      </button>
    </div>
  );
}
