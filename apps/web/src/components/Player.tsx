import {
  useEffect,
  useRef,
  useState,
  useImperativeHandle,
  type Ref,
  type ReactNode,
} from "react";
import { loadYouTubeAPI } from "../utils/loadYouTubeAPI";
import Controls from "./Controls";
import { YouTubePlayerContext } from "@/hooks/YoutubePlayerContext";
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
  videoId : string,
  totalDuration : number,
  onLocalAction?: (action: SyncAction) => void;
  ref?: Ref<SyncedYouTubePlayerHandle>; // React 19+ allows passing `ref` directly as a prop
  children?: ReactNode;
}

export type PlayerUIState = "loading" | "playing" | "paused" | "ended" | "buffering";

function SyncedYouTubePlayer({ videoId , totalDuration , onLocalAction, ref, children }: SyncedYouTubePlayerProps) {

  // DOM & YouTube instance refs (mutated without causing React re-renders)
  const containerRef = useRef<HTMLDivElement | null>(null); // Outer wrapper (used for fullscreen)
  const mountNodeRef = useRef<HTMLDivElement | null>(null); // Empty div where YT.Player mounts its iframe
  const playerRef = useRef<YT.Player | null>(null); // Holds the active YT.Player instance

  // Guard flags stored in refs so event/interval callbacks always see latest values without re-subscribing
  const isRemoteActionRef = useRef<boolean>(false); // True while applying an incoming sync action (prevents echo loops)
  const isScrubbingRef = useRef<boolean>(false); // True while user is dragging the progress slider
  const lastVolumeRef = useRef<number>(100); // Remembers volume before muting so Unmute restores it

  // UI state (triggers re-renders when controls or timestamps change)
  const [isReady, setIsReady] = useState<boolean>(false);
  const [playerState, setPlayerState] = useState<PlayerUIState>("loading");
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(totalDuration);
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
        width: '100%',
        height: '100%',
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
          onStateChange: (e: YT.OnStateChangeEvent) => {
            if (!isMounted || !window.YT) return;

            switch (e.data) {
              case YT.PlayerState.PLAYING:
                setPlayerState("playing");
                setDuration(e.target.getDuration());
                break;
              case YT.PlayerState.PAUSED:
                setPlayerState("paused");
                break;
              case YT.PlayerState.ENDED:
                setPlayerState("ended");
                break;
              case YT.PlayerState.BUFFERING:
                setPlayerState("buffering");
                break;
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

  const seekTo = (seconds: number): void => {
    if (!isReady || !playerRef.current) return;
    const targetTime = Math.max(0, Math.min(seconds, duration));
    playerRef.current.seekTo(targetTime, true);
    setCurrentTime(targetTime);
    emitAction("SEEK", { currentTime: targetTime });
  };

  const togglePlay = (): void => {
    if (!isReady || !playerRef.current || !window.YT) return;
    const state = playerRef.current.getPlayerState();

    if (state === YT.PlayerState.PLAYING) {
      playerRef.current.pauseVideo();
      emitAction("PAUSE");
    } else {
      playerRef.current.playVideo();
      emitAction("PLAY");
    }
  };

  return (
    <YouTubePlayerContext.Provider
      value={{
        playerRef,
        containerRef,
        isScrubbingRef,
        lastVolumeRef,
        isReady,
        playerState,
        currentTime,
        duration,
        volume,
        isMuted,
        setCurrentTime,
        setVolume,
        setIsMuted,
        emitAction,
        seekTo,
        togglePlay,
      }}
    >
      {/* `data-state` drives CSS visibility/styling for different playback states */}
      <div
        ref={containerRef}
        data-state={playerState}
        className="yt-player-container group flex flex-col w-full max-w-200 overflow-hidden rounded-lg p-2 shadow-2xl"
      >
        {/* Video area: maintains 16:9 normally, stretches to fill available space in fullscreen */}
        <div className="relative w-full aspect-video fullscreen:aspect-auto flex-1 min-h-0 bg-black">
          <div ref={mountNodeRef} />
        </div>

        {/* Controls sit naturally below the video without overlapping */}
        <div className="w-full shrink-0">
          <Controls
            isReady={isReady}
            playerRef={playerRef}
            playerState={playerState}
            emitAction={emitAction}
            currentTime={currentTime}
            duration={duration}
            isMuted={isMuted}
            volume={volume}
            isScrubbingRef={isScrubbingRef}
            setCurrentTime={setCurrentTime}
            setVolume={setVolume}
            setIsMuted={setIsMuted}
            lastVolumeRef={lastVolumeRef}
            containerRef={containerRef}
          />
        </div>
        {children}
      </div>
    </YouTubePlayerContext.Provider>
  );
}

export default SyncedYouTubePlayer;