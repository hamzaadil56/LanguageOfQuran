import type { ScreenProps } from '../../../lib/types';
import { PrimaryButton } from '../../../components/loq/PrimaryButton';

export default function LessonErrorScreen({ onHotspot }: ScreenProps) {
  return (
    <div
      dir="rtl"
      role="alert"
      className="flex min-h-full flex-col items-center justify-center gap-3 bg-canvas p-6 text-on-canvas"
    >
      <svg
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="text-wrong"
      >
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4M12 17h.01" />
      </svg>
      <p className="text-center font-arabic text-18 font-bold leading-arabic text-on-canvas">سبق لوڈ نہیں ہو سکا</p>
      <p className="text-center font-arabic text-14 leading-arabic text-on-canvas-muted">کوئی فعال سوال دستیاب نہیں۔</p>
      <PrimaryButton
        label="دوبارہ کوشش کریں"
        hotspot="retry"
        onClick={() => onHotspot('retry')}
        className="mt-2 min-w-40"
      />
      <button
        type="button"
        data-hotspot="exit"
        onClick={() => onHotspot('exit')}
        className="flex min-h-[54px] min-w-40 flex-row items-center justify-center rounded-lg border-2 border-brand px-5 font-arabic text-16 font-semibold leading-arabic text-brand transition active:scale-[0.988]"
      >
        کورس پر واپس
      </button>
    </div>
  );
}
