
import { Play, Pause, RotateCcw, Volume2, VolumeOff, Maximize, type LucideProps } from 'lucide-react';
import type { SyncActionType, SyncAction, PlayerUIState } from "./Player";

export interface ControlsProps {
    isReady: boolean;
    playerRef: React.RefObject<YT.Player | null>;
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

        if (state === YT.PlayerState.PLAYING) {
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

    const iconProps: LucideProps = {
        // size: 48,
        color: 'white',
        strokeWidth: 1,
        className: "fill-white",
    };

    return (
        <div className="w-full">
            <div
                data-state={playerState}
                className="z-20 flex w-full items-center gap-2.5 bg-linear-to-t from-black/85 to-transparent p-3 text-white opacity-100 transition-opacity duration-200"
            >
                <button
                    type="button"
                    onClick={togglePlay}
                    disabled={!isReady}
                    className="shrink-0 cursor-pointer px-3 py-1.5 text-white opacity-100 hover:opacity-80"
                >
                    {playerState === "playing"
                        ? <Pause {...iconProps} />
                        : playerState === "ended"
                            ? <RotateCcw {...iconProps} />
                            : <Play {...iconProps} />}
                </button>

                <span className="min-w-10.5 shrink-0 text-center text-xs font-medium tabular-nums">
                    {formatTime(currentTime)}
                </span>

                {/* Add flex-1 min-w-0 so the scrub bar stretches across the full width */}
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
                    className="min-w-0 flex-1 cursor-pointer py-1.5 text-white opacity-100 hover:opacity-80"
                />

                <span className="min-w-10.5 shrink-0 text-center text-xs font-medium tabular-nums">
                    {formatTime(duration)}
                </span>

                <button
                    type="button"
                    onClick={toggleMute}
                    disabled={!isReady}
                    className="shrink-0 cursor-pointer px-3 py-1.5 text-white opacity-100 hover:opacity-80"
                >
                    {isMuted || volume === 0 ? <Volume2 {...iconProps} /> : <VolumeOff {...iconProps} />}
                </button>

                <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={isMuted ? 0 : volume}
                    disabled={!isReady}
                    onChange={handleVolumeChange}
                    className="w-24 shrink-0 cursor-pointer py-1.5 text-white opacity-100 hover:opacity-80"
                />

                <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="shrink-0 cursor-pointer px-3 py-1.5 text-white opacity-100 hover:opacity-80"
                >
                    <Maximize {...iconProps} />
                </button>
            </div>
        </div>

    )
}

export default Controls;