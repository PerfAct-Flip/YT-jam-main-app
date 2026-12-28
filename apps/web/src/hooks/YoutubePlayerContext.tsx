import { createContext, useContext, type RefObject } from "react";
import type { PlayerUIState, SyncAction, SyncActionType } from "@/components/Player";
export interface YouTubePlayerContextType {
  // Refs
  playerRef: RefObject<YT.Player | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  isScrubbingRef: RefObject<boolean>;
  lastVolumeRef: RefObject<number>;

  // Reactive Player State
  isReady: boolean;
  playerState: PlayerUIState;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;

  // State Setters (for Controls like scrubbers/sliders)
  setCurrentTime: (time: number) => void;
  setVolume: (volume: number) => void;
  setIsMuted: (muted: boolean) => void;

  // High-level Actions (safe to call from anywhere, e.g., Controls or Chapter lists)
  emitAction: (
    type: SyncActionType,
    payload?: Partial<Omit<SyncAction, "type" | "videoId" | "timestamp">>
  ) => void;
  seekTo: (seconds: number) => void;
  togglePlay: () => void;
}


export const YouTubePlayerContext = createContext<YouTubePlayerContextType | null>(null);

export function useYouTubePlayer() {
  const context = useContext(YouTubePlayerContext);
  if (!context) {
    throw new Error("useYouTubePlayer must be used within a YouTubePlayerContext.Provider");
  }
  return context;
}