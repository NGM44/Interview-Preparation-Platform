"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { Video } from "@/content/videos";
import { YouTubeVideo } from "./youtube-video";

/** A YouTube video. Nothing but its cover image loads from YouTube until it is played. */
export function VideoPlayer({ video, playing, onPlay }: { video: Video; playing: boolean; onPlay: () => void }) {
  return (
    <div className="relative grid aspect-video min-w-0 grid-cols-1 overflow-clip rounded-xl border border-line bg-black">
      {playing ? (
        <YouTubeVideo key={video.id} video={video} />
      ) : (
        <button type="button" onClick={onPlay} aria-label={`Play video: ${video.title}, ${video.minutes} minutes`} className="group absolute inset-0 -outline-offset-4">
          <Image src={`https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`} alt="" fill unoptimized loading="eager" className="object-cover" />
          <span className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-black/75 py-2.5 pl-4 pr-5 text-[15px] font-medium text-white transition-colors group-hover:bg-black">
            <Play size={17} fill="currentColor" aria-hidden /> Play, {video.minutes} min
          </span>
        </button>
      )}
    </div>
  );
}

/** The video at the top of a lesson. */
export function LessonVideo({ video }: { video: Video }) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure className="mb-9">
      <VideoPlayer video={video} playing={playing} onPlay={() => setPlaying(true)} />
      <figcaption className="mt-2.5 text-sm leading-snug text-muted">{video.title}, by {video.channel} on YouTube</figcaption>
    </figure>
  );
}
