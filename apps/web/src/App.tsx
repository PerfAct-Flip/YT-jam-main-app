// import { Button } from "@workspace/ui/components/button";
import { useState } from "react";

import VideoLinkInput from "./features/videos/components/VideoLinkInput";
import Video from "./features/videos/components/Video";

function App() {
  const [videoId, setVideoId] = useState<string | null>(null);


  return (
    <div
      style={{
        display: "grid",
        placeItems: "center",
        minHeight: "100vh",
        background: "#121212",
        color: "#fff",
        gap: "1.5rem",
        padding: "2rem",
      }}
    >
      <div className="w-full">
        <VideoLinkInput onAddVideo={setVideoId} />
      </div>

      {videoId && (
        <Video videoId={videoId}/>
      )}
    </div>
  );
}

export default App;