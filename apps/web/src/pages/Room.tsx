import { useState } from "react";
import VideoLinkInput from "@/features/videos/components/VideoLinkInput";
import Video from "@/features/videos/components/Video";

function Room() {
    const [videoId, setVideoId] = useState<string | null>(null);

    return (
        <div>
            <div className="w-full">
                <VideoLinkInput onAddVideo={setVideoId} />
            </div>

            {videoId && (
                <Video videoId={videoId} />
            )}
        </div>
    )
}

export default Room