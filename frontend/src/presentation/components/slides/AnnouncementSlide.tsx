import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import type { AnnouncementData } from '../../../domain/models';

interface AnnouncementSlideProps {
  announcements: AnnouncementData[];
}

export function AnnouncementSlide({ announcements }: AnnouncementSlideProps) {
  const active = useMemo(
    () => announcements.filter((announcement) => announcement.active),
    [announcements],
  );
  const { index, remaining } = useScreenPlayerStore(
    useShallow(({ progressPercent, secondsPerSlide }) => {
      if (!active.length) return { index: -1, remaining: 0 };
      const elapsed = Math.min(100, Math.max(0, progressPercent)) / 100;
      const index = Math.min(active.length - 1, Math.floor(elapsed * active.length));
      const remaining = Math.max(
        0,
        Math.ceil(((index + 1) / active.length - elapsed) * secondsPerSlide),
      );
      return { index, remaining };
    }),
  );
  const announcement = active[index];
  if (!announcement) {
    return (
      <p className="m-auto py-6 text-center text-lg text-slate-600">No hay anuncios vigentes.</p>
    );
  }
  return (
    <article className="mx-auto my-2 flex min-h-[320px] w-full flex-1 flex-col justify-between gap-6 rounded-r-2xl border-l-4 border-blue-600 bg-blue-50/90 p-5 sm:p-7 xl:gap-8 xl:p-10 2xl:p-12">
      <div className="flex items-center justify-between gap-3 text-blue-700">
        <span className="rounded-full bg-blue-100 px-3.5 py-1 text-xs font-semibold xl:px-5 xl:py-1.5 xl:text-xl">
          {announcement.timeTag}
        </span>
        <span
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-100 text-lg font-extrabold tabular-nums xl:h-16 xl:w-16 xl:text-3xl"
          aria-label="Segundos para el siguiente anuncio"
        >
          {remaining}
        </span>
      </div>
      <div className="max-w-5xl space-y-5 xl:space-y-6 2xl:space-y-8">
        <h2 className="max-w-[32ch] text-balance break-words text-2xl leading-snug font-extrabold tracking-normal sm:text-3xl sm:leading-snug md:text-4xl md:leading-snug xl:text-5xl xl:leading-[1.3] 2xl:text-6xl 2xl:leading-snug">
          {announcement.title}
        </h2>
        <p className="max-w-[68ch] break-words text-base leading-relaxed text-slate-600 md:text-lg md:leading-relaxed xl:text-2xl xl:leading-[1.55] 2xl:text-3xl 2xl:leading-[1.5]">
          {announcement.description}
        </p>
      </div>
      <p className="border-t border-blue-100 pt-3 text-sm font-bold leading-relaxed text-blue-700 md:text-base md:leading-relaxed xl:pt-5 xl:text-xl xl:leading-relaxed 2xl:text-2xl 2xl:leading-[1.5]">
        Guías: {announcement.responsibleGuides.join(', ')}
      </p>
    </article>
  );
}
