// import { Button } from "@workspace/ui/components/button";
import { useRef, useState } from "react";
import SyncedYouTubePlayer, {
  type SyncedYouTubePlayerHandle,
  type SyncAction,
} from "./components/Player";

export function App() {
  const playerRef = useRef<SyncedYouTubePlayerHandle | null>(null);
  const [videoId, setVideoId] = useState<string>("Z31OaWv3jIs");

  const handleLocalAction = (action: SyncAction): void => {
    console.log("Send to partner over WebSocket:", action);
    // Later: socket.emit("video:sync", { roomId, ...action });
  };

  // Later, inside useEffect for your WebSocket / Supabase / Firebase listener:
  // socket.on("video:sync", (remoteAction: SyncAction) => {
  //   playerRef.current?.applyRemoteAction(remoteAction);
  // });

  return (
    <div
      style={{
        display: "grid",
        placeItems: "center",
        minHeight: "100vh",
        background: "#121212",
      }}
    >
      <SyncedYouTubePlayer
        ref={playerRef}
        videoId={videoId}
        onLocalAction={handleLocalAction}
      />
    </div>
  );
}