// import { useState } from "react";
import {
    type VideoChapter
} from "@workspace/shared";
import { useYouTubePlayer } from "@/hooks/YoutubePlayerContext";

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
  const { seekTo } = useYouTubePlayer();

  if (chapters.length === 0) {
    return <p className="text-sm text-neutral-400">No chapters available.</p>;
  }

  return (
    <ul className="flex flex-col divide-y divide-neutral-800">
      {chapters.map((chapter) => (
        <li key={`${chapter.start}-${chapter.title}`}>
          <button
            type="button"
            onClick={() => seekTo(chapter.start)}
            className="flex w-full items-center gap-2 p-2 text-left text-blue-400 hover:bg-neutral-900 hover:text-blue-300"
          >
            <span className="font-mono tabular-nums">
              {formatTime(chapter.start)}
            </span>
            <span>:</span>
            <span>{chapter.title}</span>
            
          </button>
        </li>
      ))}
    </ul>
  );
}