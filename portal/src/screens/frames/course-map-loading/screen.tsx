export default function CourseMapLoadingScreen() {
  return (
    <div
      dir="rtl"
      role="status"
      className="flex min-h-full flex-col items-center justify-center gap-3 bg-canvas p-6 text-on-canvas"
    >
      <span
        aria-hidden="true"
        className="size-10 animate-spin rounded-full border-4 border-accent-soft-strong border-t-accent motion-reduce:animate-none"
      />
      <p className="text-center font-arabic text-16 font-semibold leading-arabic text-on-canvas">نقشہ کھل رہا ہے…</p>
    </div>
  );
}
