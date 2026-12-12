import React, {
  useEffect,
  useRef,
  useState,
  useImperativeHandle,
  type Ref,
} from "react";
import { loadYouTubeAPI } from "../utils/loadYouTubeAPI";
import type { YTPlayer } from "../types/youtube";
// import "./SyncedYouTubePlayer.css";

// Supported watch-party events sent between synced users
export type SyncActionType = "PLAY" | "PAUSE" | "SEEK";

export interface SyncAction {
  type: SyncActionType;
  videoId: string;
  currentTime: number;
  timestamp: number;
}

// Methods exposed to parent components via `ref` (e.g., for incoming socket events)
export interface SyncedYouTubePlayerHandle {
  // Partial makes all SyncAction fields optional, while `& { type: SyncActionType }` keeps `type` required
  applyRemoteAction: (action: Partial<SyncAction> & { type: SyncActionType }) => void;
  getCurrentTime: () => number;
}

export interface SyncedYouTubePlayerProps {
  videoId: string;
  onLocalAction?: (action: SyncAction) => void;
  ref?: Ref<SyncedYouTubePlayerHandle>; // React 19+ allows passing `ref` directly as a prop
}

type PlayerUIState = "loading" | "playing" | "paused" | "ended" | "buffering";

// Converts raw seconds into `MM:SS` (or `H:MM:SS` if 1 hour or longer)
function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const mmss = `${mins}:${String(secs).padStart(2, "0")}`;
  return hrs > 0
    ? `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
    : mmss;
}

function SyncedYouTubePlayer({ videoId, onLocalAction, ref }: SyncedYouTubePlayerProps) {
  // DOM & YouTube instance refs (mutated without causing React re-renders)
  const containerRef = useRef<HTMLDivElement | null>(null); // Outer wrapper (used for fullscreen)
  const mountNodeRef = useRef<HTMLDivElement | null>(null); // Empty div where YT.Player mounts its iframe
  const playerRef = useRef<YTPlayer | null>(null); // Holds the active YT.Player instance

  // Guard flags stored in refs so event/interval callbacks always see latest values without re-subscribing
  const isRemoteActionRef = useRef<boolean>(false); // True while applying an incoming sync action (prevents echo loops)
  const isScrubbingRef = useRef<boolean>(false); // True while user is dragging the progress slider
  const lastVolumeRef = useRef<number>(100); // Remembers volume before muting so Unmute restores it

  // UI state (triggers re-renders when controls or timestamps change)
  const [isReady, setIsReady] = useState<boolean>(false);
  const [playerState, setPlayerState] = useState<PlayerUIState>("loading");
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(100);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Sends local user actions (play/pause/seek) outward to the parent/WebSocket layer
  const emitAction = (
    type: SyncActionType,
    payload: Partial<Omit<SyncAction, "type" | "videoId" | "timestamp">> = {}
  ): void => {
    // Skip emitting if this state change came from the remote partner
    if (isRemoteActionRef.current) return;

    onLocalAction?.({
      type,
      videoId,
      currentTime: playerRef.current?.getCurrentTime?.() ?? 0,
      timestamp: Date.now(),
      ...payload,
    });
  };

  // Exposes imperative methods on `playerRef` for parent components / socket listeners
  useImperativeHandle(ref, () => ({
    applyRemoteAction(action) {
      const player = playerRef.current;
      if (!player || !isReady) return;

      isRemoteActionRef.current = true;
      const targetTime = action.currentTime ?? 0;

      if (action.type === "PLAY") {
        // Only seek if drift is greater than 1.2s to avoid jarring micro-jumps
        if (Math.abs(player.getCurrentTime() - targetTime) > 1.2) {
          player.seekTo(targetTime, true);
        }
        player.playVideo();
      } else if (action.type === "PAUSE") {
        player.seekTo(targetTime, true);
        player.pauseVideo();
      } else if (action.type === "SEEK") {
        player.seekTo(targetTime, true);
        setCurrentTime(targetTime);
      }

      // Brief delay lets YouTube finish firing immediate player events before re-enabling local emits
      window.setTimeout(() => {
        isRemoteActionRef.current = false;
      }, 300);
    },
    getCurrentTime() {
      return playerRef.current?.getCurrentTime?.() ?? 0;
    },
  }));

  // Loads the YouTube IFrame API and creates/destroys the player when `videoId` changes
  useEffect(() => {
    let isMounted = true;

    loadYouTubeAPI().then((YT) => {
      // Bail out if the component unmounted or `videoId` changed while the API script was loading
      if (!isMounted || !mountNodeRef.current) return;

      playerRef.current = new YT.Player(mountNodeRef.current, {
        videoId,
        playerVars: {
          autoplay: 0,
          controls: 0, // Hide YouTube's native control bar in favor of custom controls
          disablekb: 1, // Disable YouTube's built-in keyboard shortcuts
          playsinline: 1, // Keep playback inline on mobile instead of forcing fullscreen
          rel: 0, // Limit related videos at end
          origin: window.location.origin.startsWith("http")
            ? window.location.origin
            : undefined,
        },
        events: {
          onReady: (e) => {
            if (!isMounted) return;
            setIsReady(true);
            setPlayerState("paused");
            setDuration(e.target.getDuration());
            setVolume(e.target.getVolume());
            setIsMuted(e.target.isMuted());
          },
          onStateChange: (e) => {
            if (!isMounted || !window.YT) return;
            const YTState = window.YT.PlayerState;

            if (e.data === YTState.PLAYING) {
              setPlayerState("playing");
              setDuration(e.target.getDuration());
            } else if (e.data === YTState.PAUSED) {
              setPlayerState("paused");
            } else if (e.data === YTState.ENDED) {
              setPlayerState("ended");
            } else if (e.data === YTState.BUFFERING) {
              setPlayerState("buffering");
            }
          },
          onError: (e) => console.error("YouTube Player Error:", e.data),
        },
      });
    });

    // Clean up player instance and mark effect inactive on unmount or `videoId` change
    return () => {
      isMounted = false;
      playerRef.current?.destroy?.();
      playerRef.current = null;
    };
  }, [videoId]);

  // Polls playback time and total duration every 250ms while the player is ready
  useEffect(() => {
    if (!isReady) return;

    const interval = window.setInterval(() => {
      // Pause automatic slider updates while the user is actively dragging the seekbar
      if (!playerRef.current || isScrubbingRef.current) return;

      setCurrentTime(playerRef.current.getCurrentTime());
      const dur = playerRef.current.getDuration();
      if (dur > 0) setDuration(dur);
    }, 250);

    return () => window.clearInterval(interval);
  }, [isReady]);

  // Toggles between play and pause and notifies the sync layer
  const togglePlay = (): void => {
    if (!isReady || !playerRef.current || !window.YT) return;
    const state = playerRef.current.getPlayerState();

    if (state === window.YT.PlayerState.PLAYING) {
      playerRef.current.pauseVideo();
      emitAction("PAUSE");
    } else {
      playerRef.current.playVideo();
      emitAction("PLAY");
    }
  };

  // Updates displayed timestamp live as the user drags the progress bar
  const handleScrubChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    isScrubbingRef.current = true;
    const pct = Number(e.target.value);
    setCurrentTime((pct / 100) * duration);
  };

  // Commits the seek position when the user releases the mouse/touch on the progress bar
  const handleScrubCommit = (
    e: React.SyntheticEvent<HTMLInputElement>
  ): void => {
    if (!isReady || !playerRef.current) return;
    const target = e.currentTarget;
    const pct = Number(target.value);
    const targetTime = (pct / 100) * duration;

    playerRef.current.seekTo(targetTime, true);
    setCurrentTime(targetTime);
    isScrubbingRef.current = false;
    emitAction("SEEK", { currentTime: targetTime });
  };

  // Updates player volume (0–100) and mutes/unmutes at boundary values
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    if (!isReady || !playerRef.current) return;
    const newVol = Number(e.target.value);
    setVolume(newVol);
    playerRef.current.setVolume(newVol);

    if (newVol === 0) {
      playerRef.current.mute();
      setIsMuted(true);
    } else {
      lastVolumeRef.current = newVol;
      if (playerRef.current.isMuted()) {
        playerRef.current.unMute();
      }
      setIsMuted(false);
    }
  };

  // Toggles mute while preserving the previous non-zero volume level
  const toggleMute = (): void => {
    if (!isReady || !playerRef.current) return;

    if (isMuted || volume === 0) {
      const restored = lastVolumeRef.current || 100;
      playerRef.current.unMute();
      playerRef.current.setVolume(restored);
      setVolume(restored);
      setIsMuted(false);
    } else {
      lastVolumeRef.current = volume || 100;
      playerRef.current.mute();
      setVolume(0);
      setIsMuted(true);
    }
  };

  // Toggles fullscreen on the outer player container so custom controls stay visible
  const toggleFullscreen = (): void => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    // `data-state` drives CSS visibility/styling for different playback states
    <div
      ref={containerRef}
      data-state={playerState}
      className="group relative aspect-video w-full max-w-[800px] overflow-hidden rounded-lg bg-black shadow-2xl"
    >
      {/* Target container replaced by YouTube's <iframe> */}
      <div
        ref={mountNodeRef}
        className="h-full w-full border-0 [&>iframe]:h-full [&>iframe]:w-full"
      />

      {/* Transparent overlay above iframe so clicking the video toggles play/pause */}
      <div
        onClick={togglePlay}
        className="absolute inset-0 z-10 cursor-pointer bg-transparent"
      />

      {/* Custom control bar */}
      <div
        data-state={playerState}
        className="absolute right-0 bottom-0 left-0 z-20 flex items-center gap-2.5 bg-gradient-to-t from-black/85 to-transparent p-3 text-white opacity-100 transition-opacity duration-200 data-[state=playing]:opacity-0 data-[state=playing]:group-hover:opacity-100"
      >
        <button
          type="button"
          onClick={togglePlay}
          disabled={!isReady}
          className="cursor-pointer rounded bg-[#ff4757] px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#ff6b81] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {playerState === "playing"
            ? "Pause"
            : playerState === "ended"
            ? "Replay"
            : "Play"}
        </button>

        <span className="min-w-[42px] text-center text-xs font-medium tabular-nums">
          {formatTime(currentTime)}
        </span>

        <input
          type="range"
          min="0"
          max="100"
          step="0.1"
          value={progressPercent}
          disabled={!isReady}
          onChange={handleScrubChange}
          onMouseUp={handleScrubCommit}
          onTouchEnd={handleScrubCommit}
          className="h-1.5 flex-1 cursor-pointer accent-[#ff4757] disabled:cursor-not-allowed disabled:opacity-50"
        />

        <span className="min-w-[42px] text-center text-xs font-medium tabular-nums">
          {formatTime(duration)}
        </span>

        <button
          type="button"
          onClick={toggleMute}
          disabled={!isReady}
          className="cursor-pointer rounded bg-[#ff4757] px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#ff6b81] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isMuted || volume === 0 ? "Unmute" : "Mute"}
        </button>

        <input
          type="range"
          min="0"
          max="100"
          step="1"
          value={isMuted ? 0 : volume}
          disabled={!isReady}
          onChange={handleVolumeChange}
          className="h-1.5 w-[70px] cursor-pointer accent-[#ff4757] disabled:cursor-not-allowed disabled:opacity-50"
        />

        <button
          type="button"
          onClick={toggleFullscreen}
          className="cursor-pointer rounded bg-[#ff4757] px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#ff6b81]"
        >
          ⛶
        </button>
      </div>
    </div>
  );
}

export default SyncedYouTubePlayer;