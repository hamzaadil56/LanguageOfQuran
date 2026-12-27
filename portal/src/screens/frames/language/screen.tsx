import type { ScreenProps } from '../../../lib/types';
import { LanguageOptionCard } from '../../../components/loq/LanguageOptionCard';
import { PrimaryButton } from '../../../components/loq/PrimaryButton';
import { ProgressHeader } from '../../../components/loq/ProgressHeader';
import { ScreenFooter } from '../../../components/loq/ScreenFooter';

export default function LanguageScreen({ onHotspot }: ScreenProps) {
  return (
    <div dir="rtl" className="flex min-h-full flex-col bg-background text-foreground">
      <ProgressHeader title="اپنی زبان منتخب کریں" stepLabel="قدم ۱ از ۹" progress={0} />
      <div className="flex-1 px-4 pb-6 pt-5">
        <p className="mb-5 font-arabic text-15 leading-arabic text-neutral-700">آپ کس زبان میں سیکھنا پسند کریں گے؟</p>
        <div className="flex flex-col gap-3">
          <LanguageOptionCard
            glyph="ا"
            name="اردو"
            description="اپنی مادری زبان میں سیکھیں"
            selected
          />
          <LanguageOptionCard
            glyph="A"
            name="English"
            description="English coming soon"
            badge="جلد آ رہا ہے"
            script="latin"
            selected={false}
            disabled
          />
        </div>
      </div>
      <ScreenFooter>
        <PrimaryButton label="آگے بڑھیں" hotspot="continue" onClick={() => onHotspot('continue')} />
      </ScreenFooter>
    </div>
  );
}
