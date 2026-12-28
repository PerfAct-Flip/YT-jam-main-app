import { useState, type FormEvent } from "react";

interface VideoLinkInputProps {
  onAddVideo: (videoId: string) => void;
  disabled?: boolean;
}

function extractVideoId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";

  try {
    const url = new URL(trimmed);
    if (url.hostname === "youtu.be") {
      return url.pathname.slice(1).split("/")[0] ?? "";
    }
    if (url.hostname.endsWith("youtube.com")) {
      const v = url.searchParams.get("v");
      if (v) return v;
      const parts = url.pathname.split("/").filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === "embed" || p === "shorts");
      if (embedIdx !== -1 && parts[embedIdx + 1]) return parts[embedIdx + 1];
    }
  } catch {
    // Not a URL—treat as a raw video ID
  }

  return trimmed;
}

function VideoLinkInput({ onAddVideo, disabled = false }: VideoLinkInputProps) {
  const [rawInput, setRawInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const videoId = extractVideoId(rawInput);

    if (!videoId) {
      setError("Paste a YouTube link or video ID.");
      return;
    }

    setError(null);
    onAddVideo(videoId);
    setRawInput("");
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col w-full bg-neutral-700">
      <label htmlFor="video-link-input" className="text-2xl">Enter Video ID or Link</label>
      <input
        id="video-link-input"
        type="text"
        value={rawInput}
        onChange={(e) => {
          setRawInput(e.target.value);
          if (error) setError(null);
        }}
        placeholder="e.g. Z31OaWv3j or https://youtu.be/..."
        disabled={disabled}
        className="border p-2 w-"
      />
      <button type="submit" disabled={disabled}>
        Add to Jam
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export default VideoLinkInput;