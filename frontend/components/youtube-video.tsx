"use client";

import { Play, RotateCcw, SkipForward } from "lucide-react";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { CHECK_POINTS, checksOf, type VideoCheck } from "@/content/video-checks";
import type { Video } from "@/content/videos";
import { answerCheck, skipCheck } from "@/lib/video-checks";
import { QuizOptions } from "./mdx/quiz";
import { Coin } from "./wallet";

/** The parts of YouTube's player API used here: https://developers.google.com/youtube/iframe_api_reference */
type Player = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getPlayerState(): number;
};
type PlayerApi = {
  ready(callback: () => void): void;
  Player: new (frame: HTMLIFrameElement, options: { events: { onReady: () => void } }) => Player;
};
const ENDED = 0;
const PLAYING = 1;

const focus = (element: HTMLElement | null) => element?.focus();
const secondButton = "flex h-9 items-center gap-2 rounded-full border border-line px-4 text-sm font-medium hover:bg-raised";

/** The question, over the stopped video. On a phone it is taller than the video, and the player grows to fit it. */
function FocusCheck({ videoId, check, onContinue }: { videoId: string; check: VideoCheck; onContinue: (from?: number) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [earned, setEarned] = useState(0);
  const right = picked === check.answer;

  const pick = (option: number, button: HTMLElement) => {
    setPicked(option);
    setEarned(answerCheck(videoId, check, option, button));
  };

  const skip = () => {
    skipCheck(videoId, check);
    onContinue();
  };

  return (
    <div ref={focus} tabIndex={-1} role="group" aria-label="Focus check" className="relative flex flex-col justify-center bg-bg px-5 py-5 outline-none sm:px-8">
      <div className="mx-auto w-full max-w-xl">
        <p className="flex items-center gap-3 text-sm text-muted">
          <span className="flex-1">Focus check: {check.topic}</span>
          <span className="flex items-center gap-1.5 whitespace-nowrap"><Coin size={16} /> {CHECK_POINTS.right} points</span>
        </p>
        <p className="mb-3.5 mt-1.5 text-[17px] font-medium leading-snug">{check.q}</p>
        <QuizOptions item={check} picked={picked} onPick={pick} />
        <div aria-live="polite">
          {picked !== null && (
            <p className="mt-3.5 text-[15px] leading-relaxed text-muted">
              <strong className={`font-medium ${right ? "text-done" : "text-hard"}`}>{right ? "Correct." : "Not quite."}</strong> {check.why}{" "}
              <span className="font-medium text-text">{earned ? `You earned ${earned} points.` : "You already have the points for this one."}</span>
            </p>
          )}
        </div>
        {picked === null ? (
          <button type="button" onClick={skip} className={`${secondButton} mt-3.5`}>
            <SkipForward size={15} aria-hidden /> Skip question
          </button>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button ref={focus} type="button" onClick={() => onContinue()} className="flex h-9 items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-on-accent hover:opacity-90">
              <Play size={15} fill="currentColor" aria-hidden /> Keep watching
            </button>
            {!right && (
              <button type="button" onClick={() => onContinue(check.from)} className={secondButton}>
                <RotateCcw size={15} aria-hidden /> Watch that part again
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** A YouTube video that plays straight away, and stops for each of its focus checks until the learner answers or skips. */
export function YouTubeVideo({ video }: { video: Video }) {
  const checks = checksOf(video.id);
  const frame = useRef<HTMLIFrameElement>(null);
  const player = useRef<Player>(null);
  const wasFullscreen = useRef(false);
  const [done, setDone] = useState(0);
  const [asking, setAsking] = useState(false);
  const check = checks[done];

  // The button that was pressed is gone once the player shows, so keyboard focus moves to the player.
  useEffect(() => {
    if (!asking) focus(frame.current);
  }, [asking]);

  function connect() {
    const { YT } = window as unknown as { YT: PlayerApi };
    YT.ready(() => {
      if (!frame.current) return;
      const connected = new YT.Player(frame.current, { events: { onReady: () => { player.current = connected; } } });
    });
  }

  // YouTube has no event for reaching a time, so look twice a second. Skipping past a check does not avoid it, and a
  // video started again with a media key while the question is open is stopped again.
  useEffect(() => {
    if (!check) return;
    const timer = setInterval(() => {
      const video = player.current;
      if (!video || (!asking && video.getCurrentTime() < check.at)) return;
      if (video.getPlayerState() === PLAYING) video.pauseVideo();
      if (asking) return;
      // Only the video is on the screen in full screen, so the question would be hidden.
      wasFullscreen.current = document.fullscreenElement === frame.current;
      if (wasFullscreen.current) document.exitFullscreen().catch(() => {});
      setAsking(true);
    }, 500);
    return () => clearInterval(timer);
  }, [check, asking]);

  function goOn(from?: number) {
    setAsking(false);
    setDone(done + 1);
    if (from !== undefined) player.current?.seekTo(from, true);
    // Playing a video that has ended would start it from the beginning.
    if (from !== undefined || player.current?.getPlayerState() !== ENDED) player.current?.playVideo();
    if (wasFullscreen.current) frame.current?.requestFullscreen().catch(() => {});
  }

  return (
    <>
      {/* Without this script the video still plays, but does not stop for checks. */}
      {checks.length > 0 && <Script src="https://www.youtube.com/iframe_api" onReady={connect} />}
      <iframe
        ref={frame}
        src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&enablejsapi=1`}
        title={video.title}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin" // YouTube refuses to play without a referrer
        allowFullScreen
        inert={asking}
        className="absolute inset-0 size-full"
      />
      {check && asking && <FocusCheck key={check.at} videoId={video.id} check={check} onContinue={goOn} />}
    </>
  );
}
