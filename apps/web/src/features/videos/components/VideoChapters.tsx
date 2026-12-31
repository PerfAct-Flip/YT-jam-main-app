// import { useState } from "react";
import {
  type VideoChapter
} from "@workspace/shared";
import { useYouTubePlayer } from "@/hooks/YoutubePlayerContext";
import { Play} from "lucide-react"
export interface Chapter {
  title: string;
  startSec: number;
}

interface VideoChaptersProps {
  chapters: VideoChapter[];
}

function formatTime(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export default function VideoChapters({ chapters }: VideoChaptersProps) {
  const { currentTime, seekTo } = useYouTubePlayer();
  const currentChapterIndex = chapters.reduce((activeIndex, chapter, index) => {
    if (
      !Number.isFinite(currentTime) ||
      !Number.isFinite(chapter.start) ||
      chapter.start > currentTime ||
      (activeIndex !== -1 && chapter.start < chapters[activeIndex].start)
    ) {
      return activeIndex;
    }

    return index;
  }, -1)

  if (chapters.length === 0) {
    return <p className="text-sm text-neutral-400">No chapters available.</p>;
  }

  return (
    <ul className="flex flex-col divide-y divide-neutral-800">
      {chapters.map((chapter, index) => {
        const isCurrent = index === currentChapterIndex;
        return (
          <li key={`${chapter.start}-${chapter.title}`}>
            <button
              type="button"
              onClick={() => seekTo(chapter.start)}
              className={`flex w-full items-center gap-2 p-2 text-left text-blue-400 hover:bg-neutral-900 hover:text-blue-300
                ${isCurrent ? "bg-blue-950"
                    : "hover:bg-white/6" }
                `}
            >
              <span className="font-mono tabular-nums">
                {formatTime(chapter.start)}
              </span>
              <span>:</span>
              <span>{chapter.title}</span>
                {isCurrent ? (
                  <span className="flex shrink-0 items-center gap-1.5 text-[10px] font-semibold tracking-wider text-rose-300">
                    <span className="size-1.5 animate-pulse rounded-full bg-rose-400" />
                    NOW
                  </span>
                ) : (
                  <Play
                    size={14}
                    className="shrink-0 text-rose-300 opacity-0 transition group-hover:opacity-100"
                    aria-hidden="true"
                  />
                )}

            </button>
          </li>
        )
      })}
    </ul>
  );
}