export function UstadAvatar() {
  return (
    <div role="img" aria-label="استاد" className="relative mb-6 flex size-[132px] items-center justify-center rounded-full bg-accent-soft">
      <div className="flex size-[104px] items-center justify-center rounded-full border-4 border-background bg-brand shadow-md">
        <span className="font-arabic text-36 font-bold leading-arabic text-accent">ع</span>
      </div>
      <span className="absolute -bottom-1 rounded-full border-[3px] border-background bg-accent px-3 py-0.5 font-arabic-label text-12 font-bold leading-body text-on-accent">
        استاد
      </span>
    </div>
  );
}
