"use client";

import { Play } from "lucide-react";
import { useRef, useState } from "react";

type ClipProps = { name: string; title: string; seconds: number; children: React.ReactNode };

/**
 * A short vertical video beside the text that explains the same idea. On phones the video comes first.
 * Needs public/videos/<name>.mp4, .jpg (poster) and .vtt (captions).
 */
export function Clip({ name, title, seconds, children }: ClipProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const src = `/videos/${name}`;

  const start = () => {
    setStarted(true);
    video.current?.focus();
    video.current?.play().catch(() => setStarted(false));
  };

  const pauseOthers = () => {
    document.querySelectorAll("video").forEach((other) => {
      if (other !== video.current) other.pause();
    });
  };

  return (
    <div className="my-5 flex flex-col gap-x-7 gap-y-5 sm:flex-row-reverse sm:items-start">
      <figure className="mx-auto w-full max-w-72 shrink-0 sm:mt-1.5 sm:w-60">
        <div className="relative overflow-hidden rounded-xl border border-line bg-surface">
          {/* The files are 9:16 with empty bands above and below, so the page shows the middle 3:4. Full screen shows it all. */}
          <video
            ref={video}
            className="block aspect-[3/4] w-full object-cover [&:fullscreen]:object-contain"
            poster={`${src}.jpg`}
            preload="none"
            playsInline
            controls={started}
            tabIndex={started ? undefined : -1} // lets start() move focus here before the controls exist
            aria-label={title}
            onPlay={pauseOthers}
          >
            <source src={`${src}.mp4`} type="video/mp4" />
            <track kind="captions" src={`${src}.vtt`} srcLang="en" label="English" />
          </video>
          {!started && (
            <button type="button" onClick={start} aria-label={`Play video: ${title}, ${seconds} seconds`} className="group absolute inset-0 flex items-end justify-center pb-3">
              <span className="flex items-center gap-2 rounded-full bg-black/75 py-2 pl-3.5 pr-4 text-sm font-medium text-white transition-colors group-hover:bg-black">
                <Play size={15} fill="currentColor" aria-hidden /> {seconds} sec
              </span>
            </button>
          )}
        </div>
        <figcaption className="mt-2.5 text-sm leading-snug text-faint">{title}</figcaption>
      </figure>
      <div className="prose min-w-0 flex-1">{children}</div>
    </div>
  );
}
