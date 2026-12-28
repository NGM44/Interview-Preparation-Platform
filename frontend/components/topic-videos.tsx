"use client";

import { Play } from "lucide-react";
import { useState } from "react";
import type { Video } from "@/content/videos";
import { useCheckScore } from "@/lib/video-checks";
import { VideoPlayer } from "./video-player";

/** How many focus checks a video has, and how the learner did once they reached one. */
function CheckScore({ videoId }: { videoId: string }) {
  const { total, right, wrong, skipped } = useCheckScore(videoId);
  if (!total) return null;
  const checks = total === 1 ? "focus check" : "focus checks";
  return (
    <span className={`mt-0.5 block text-[13px] ${wrong ? "text-hard" : right && !skipped ? "text-done" : "text-muted"}`}>
      {right || wrong ? `${right} of ${total} ${checks} right` : `${total} ${checks}`}
      {skipped > 0 && `, ${skipped} skipped`}
    </span>
  );
}

/** A video player with the list of videos beside it. */
export function TopicVideos({ videos }: { videos: Video[] }) {
  const [current, setCurrent] = useState(videos[0]);
  const [playing, setPlaying] = useState(false);

  const play = (video: Video) => {
    setCurrent(video);
    setPlaying(true);
  };

  return (
    <section aria-label="Videos" className="mt-7 grid gap-3 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-5">
      <VideoPlayer video={current} playing={playing} onPlay={() => play(current)} />
      <ol className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
        {videos.map((video) => {
          const active = video.id === current.id;
          return (
            <li key={video.id}>
              <button
                type="button"
                onClick={() => play(video)}
                aria-current={active || undefined}
                className={`flex h-full w-full gap-3 rounded-xl border p-3.5 text-left transition-colors xl:items-center ${active ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-faint"}`}
              >
                <Play size={16} fill="currentColor" aria-hidden className={`mt-0.5 shrink-0 xl:mt-0 ${active ? "text-accent" : "text-faint"}`} />
                <span className="min-w-0">
                  <span className="line-clamp-3 text-[15px] font-medium leading-snug xl:line-clamp-2">{video.title}</span>
                  <span className="mt-1 block text-[13px] text-muted">{video.channel}, {video.minutes} min</span>
                  <CheckScore videoId={video.id} />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
