
import { Play } from 'lucide-react';
import type { YTPlayer } from "../types/youtube";
import type { SyncActionType, SyncAction, PlayerUIState } from "./Player";

export interface ControlsProps {
    isReady: boolean;
    playerRef: React.RefObject<YTPlayer | null>;
    playerState: PlayerUIState;
    emitAction: (
        type: SyncActionType,
        payload?: Partial<Omit<SyncAction, "type" | "videoId" | "timestamp">>
    ) => void;
    currentTime: number;
    duration: number;
    isMuted: boolean;
    volume: number;
    isScrubbingRef: React.RefObject<boolean>;
    setCurrentTime: React.Dispatch<React.SetStateAction<number>>;
    setVolume: React.Dispatch<React.SetStateAction<number>>;
    setIsMuted: React.Dispatch<React.SetStateAction<boolean>>;
    lastVolumeRef: React.RefObject<number>;
    containerRef: React.RefObject<HTMLDivElement | null>;
}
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
function Controls({
    isReady,
    playerRef,
    playerState,
    emitAction,
    currentTime,
    duration,
    isMuted,
    volume,
    isScrubbingRef,
    setCurrentTime,
    setVolume,
    setIsMuted,
    lastVolumeRef,
    containerRef,
}: ControlsProps) {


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
        <div className=' bg-amber-500'>
            {/* left */}
            <div>
                <button
                    type="button"
                    onClick={togglePlay}
                >
                    <Play size={48} color="red" strokeWidth={1} />
                </button>
                {/* Current time */}
                <div
                    data-state={playerState}
                    className="absolute right-0 bottom-0 left-0 z-20 flex items-center gap-2.5 bg-linear-to-t from-black/85 to-transparent p-3 text-white opacity-100 transition-opacity duration-200 data-[state=playing]:opacity-0 data-[state=playing]:group-hover:opacity-100"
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

                    <span className="min-w-10.5 text-center text-xs font-medium tabular-nums">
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

                    <span className="min-w-10.5 text-center text-xs font-medium tabular-nums">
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
                        className="h-1.5 w-17.5 cursor-pointer accent-[#ff4757] disabled:cursor-not-allowed disabled:opacity-50"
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
        </div>
    )
}

export default Controls;