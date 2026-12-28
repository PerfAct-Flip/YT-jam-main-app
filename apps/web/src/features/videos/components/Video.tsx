import { useVideoDetail } from "../api/videos.api";
import { useRef } from "react";
import VideoChapters from "./VideoChapters";
import SyncedYouTubePlayer, {
    type SyncedYouTubePlayerHandle,
    type SyncAction
} from "@/components/Player";
interface VideoProps {
    videoId : string;

}
function Video({ videoId }: VideoProps)  {
    const { data, isPending, isError, error } = useVideoDetail(videoId);
    const title = data?.title ?? "Loading...";

    const playerRef = useRef<SyncedYouTubePlayerHandle | null>(null);
    const handleLocalAction = (action: SyncAction): void => {
        console.log("Send to partner over WebSocket:", action);
        // Later: socket.emit("video:sync", { roomId, ...action });
    };

    // Later, inside useEffect for your WebSocket / Supabase / Firebase listener:
    // socket.on("video:sync", (remoteAction: SyncAction) => {
    //   playerRef.current?.applyRemoteAction(remoteAction);
    // });


    if (isPending) return (<> Loading Video...</>);
    if (isError) return (<> Video not found</>);
    return (
        <div className="flex">
            <h1>{title}</h1>
            {data && (
                <div>
                    <SyncedYouTubePlayer
                        ref={playerRef}
                        videoId={videoId}
                        totalDuration={data.duration}
                        onLocalAction={handleLocalAction}
                    >
                        <VideoChapters chapters={data.chapters} />
                    </SyncedYouTubePlayer>
                </div>
            )}
        </div>
    )
}

export default Video;