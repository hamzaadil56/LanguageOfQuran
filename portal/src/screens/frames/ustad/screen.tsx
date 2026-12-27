import type { ScreenProps } from '../../../lib/types';
import { PrimaryButton } from '../../../components/loq/PrimaryButton';
import { ProgressHeader } from '../../../components/loq/ProgressHeader';
import { ScreenFooter } from '../../../components/loq/ScreenFooter';
import { UstadAvatar } from '../../../components/loq/UstadAvatar';

export default function UstadScreen({ onHotspot }: ScreenProps) {
  return (
    <div dir="rtl" className="flex min-h-full flex-col bg-background text-foreground">
      <ProgressHeader
        title="آپ کا استاد"
        stepLabel="قدم ۲ از ۹"
        progress={1 / 8}
        onBack={() => onHotspot('back')}
      />
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-6">
        <UstadAvatar />
        <div className="w-full rounded-xl border border-border bg-background p-5 shadow-sm">
          <p className="text-center font-arabic text-16 font-bold leading-arabic text-accent">السلام علیکم!</p>
          <h3 className="mt-2 text-center font-arabic text-24 font-bold leading-arabic text-primary">میں آپ کا استاد ہوں</h3>
          <p className="mt-3 text-center font-arabic text-15 leading-arabic text-neutral-700">
            میں آپ کے ساتھ قدم بہ قدم چلوں گا اور آپ کو قرآن کی زبان — عربی — سکھاؤں گا۔ آپ کو صرف سیکھنے کا جذبہ رکھنا ہے، باقی
            راستہ میں دکھاؤں گا۔
          </p>
        </div>
      </div>
      <ScreenFooter>
        <PrimaryButton label="چلیں شروع کریں" hotspot="continue" onClick={() => onHotspot('continue')} />
      </ScreenFooter>
    </div>
  );
}
