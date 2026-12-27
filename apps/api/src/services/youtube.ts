import { z } from "zod";
import {
    videoChapterSchema,
    videoDetailSchema,
    type VideoChapter,
    type VideoDetail,
} from "@workspace/shared";

const youtubeVideoResponseSchema = z.object({
    items: z
        .array(
            z.object({
                snippet: z
                    .object({
                        title: z.string().optional(),
                        description: z.string().optional(),
                    })
                    .optional(),
                contentDetails: z
                    .object({
                        duration: z.string().optional(),
                    })
                    .optional(),
            })
        )
        .optional(),
});

function toSeconds(iso: string): number {
    const match = iso.match(
        /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/
    );

    if (!match) {
        throw new Error(`Invalid ISO 8601 duration: ${iso}`);
    }

    const [, d, h, m, s] = match;

    return (
        Number(d ?? 0) * 86_400 +
        Number(h ?? 0) * 3_600 +
        Number(m ?? 0) * 60 +
        Number(s ?? 0)
    );
}

export function toChapters(description: string): VideoChapter[] {
    const parsed: VideoChapter[] = [];
    for (const line of description.split(/\r?\n/)) {
        const cleaned = line.trim().replace(/^[-*•]\s+/, "");
        const hit = cleaned.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})\s+(.+)$/);
        if (!hit) continue;
        const [, h, m, s, rawTitle] = hit;
        if (!rawTitle) continue;
        const candidate = {
            start: Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s),
            title: (rawTitle ?? "").replace(/^[-–—]\s*/, "").trim()
        }
        const result = videoChapterSchema.safeParse(candidate);
        if (result.success) parsed.push(result.data);
    }
    return parsed;
}
export async function getVideoDetail(videoId: string): Promise<VideoDetail | null> {
    const KEY = process.env.YOUTUBE_API_KEY;

    if (!KEY) throw new Error("Missing YouTube API key");


    // setting params 
    // Import node:url if uncommenting url
    // const url = new URL("https://youtube.googleapis.com/youtube/v3/videos")
    // const part = ["snippet", "contentDetails", "statistics"];
    // const videoId = "Z31OaWv3jIs";
    // const params = {
    //     part: part.join(","),
    //     id: videoId,
    //     key: KEY,
    // };
    // for (const [key, value] of Object.entries(params)) {
    //     if (value !== undefined && value !== null) {
    //         url.searchParams.set(key, String(value));
    //     }
    // }

    const query = new URLSearchParams({
        part: 'snippet,contentDetails',
        id: videoId,
        key: KEY
    })
    const endpoint = `https://youtube.googleapis.com/youtube/v3/videos?${query.toString()}`;
    const response = await fetch(endpoint);

    if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`YouTube API error (${response.status}): ${errorBody}`);
    }

    const data = (await response.json());
    const parsed = youtubeVideoResponseSchema.safeParse(data);
    if (!parsed.success) {
        throw new Error("Unexpected YouTube API response shape");
    }

    const video = parsed.data.items?.[0];
    if (!video) return null;

    const detail = {
        title: video.snippet?.title ?? "Untitled",
        duration: toSeconds(video.contentDetails?.duration ?? "PT0S"),
        chapters: toChapters(video.snippet?.description ?? ""),
    };
    return videoDetailSchema.parse(detail);
}
// SAMPLE RESPONSE

// const res = {
//     "kind": "youtube#videoListResponse",
//     "etag": "7xiizpv4l73nDGedDOfDZ1tXYRA",
//     "items": [
//         {
//             "kind": "youtube#video",
//             "etag": "ktcVzez_7tE7xI1hQnb33xTq20Q",
//             "id": "Z31OaWv3jIs",
//             "snippet": {
//                 "publishedAt": "2026-11-13T16:11:29Z",
//                 "channelId": "UCUwOWMjzvIY0_NmmwyMtKzw",
//                 "title": "YouTube Won't Let You Do This With Its Player (Here's the Workaround)",
//                 "description": "Learn the YouTube IFrame API by building a custom YouTube player with JavaScript. On Stackline, a small site for frontend courses, Kabir puts his own controls under a real YouTube video: play and pause, a seek bar that shows the loaded range, the time, volume and mute, playback speed, chapters, keyboard shortcuts, full screen and error messages. Then a little of the YouTube Data API v3 fetches the title, the length and the chapters, with the API key kept on a small Node server instead of in the page.\n\nYou'll also see what the YouTube Player API can't do anymore (no caption on/off switch, no setPlaybackQuality, modestbranding and showinfo do nothing) and YouTube's rules for custom players: nothing on top of the player, its logo and links stay visible, and at least 200 by 200 pixels.\n\nWhat you'll learn:\n- why a plain embed iframe can't talk to your page (origins), and how the API works through it\n- loading youtube.com/iframe_api, onYouTubeIframeAPIReady and new YT.Player\n- playerVars: controls, disablekb, playsinline, rel and origin (and why enablejsapi is already added)\n- onReady and onStateChange: the click asks, the event answers\n- no timeupdate event: polling getCurrentTime with requestAnimationFrame\n- a seek bar with getVideoLoadedFraction, and seekTo with allowSeekAhead false while dragging, true on release\n- setVolume, mute, unMute, isMuted and getVolume\n- getAvailablePlaybackRates, setPlaybackRate and onPlaybackRateChange\n- keyboard shortcuts that stay quiet in inputs, and full screen on your own wrapper\n- onError codes 100, 101 and 150, and one honest message\n- YouTube Data API videos.list: snippet and contentDetails, quota, and an API key that never reaches the page\n- turning PT8M35S into seconds and description timestamps into chapters\n- API key restrictions, and chapter buttons that seek the player\n\nThe homework is in the pinned comment.\n\nChapters\n0:00 A custom YouTube player on Stackline\n1:06 The plain embed: an iframe your page can't control\n1:38 Origins, and a remote through the glass\n2:06 Load the IFrame Player API and create the player\n2:56 playerVars: controls, disablekb, playsinline, rel, origin\n3:38 YouTube's rules for custom players\n4:12 onReady and onStateChange\n5:10 No timeupdate: polling with requestAnimationFrame\n6:11 The seek bar: loaded range and seekTo\n7:10 Volume and mute\n7:28 Playback speed and onPlaybackRateChange\n8:08 What the API can't do: quality and captions\n8:38 Keyboard shortcuts and full screen\n9:19 Errors: onError codes\n9:43 YouTube Data API v3: videos.list\n10:18 Keep the API key on a server\n10:52 Duration and chapters from the description\n11:30 Key restrictions, and what was tested\n11:54 Chapters in the page\n12:19 The finished player\n12:40 Homework: resume where you left off\n\nWhat was tested\nEvery player result in the video ran against YouTube's real IFrame Player API in Chromium, and the values on screen were measured there (122 new getCurrentTime values in 122 frames, eight playback rates, 1.3 accepted, volume 40 kept while muted, error 150 for a made-up video ID). The Data API part ran against a saved response in the same shape as YouTube's, because no real API key was used: the parsing and the three fields were tested, the live call to googleapis.com was not.\n\nSources\n- YouTube IFrame Player API reference: https://developers.google.com/youtube/iframe_api_reference\n- YouTube embedded player parameters: https://developers.google.com/youtube/player_parameters\n- YouTube API Services Developer Policies: https://developers.google.com/youtube/terms/developer-policies\n- YouTube Data API, videos.list: https://developers.google.com/youtube/v3/docs/videos/list\n- YouTube Data API quota: https://developers.google.com/youtube/v3/determine_quota_cost\n- API key best practices (Google Cloud): https://cloud.google.com/docs/authentication/api-keys-use\n- Video chapters (YouTube Help): https://support.google.com/youtube/answer/9884579\n\nAbout what you see\n- Stackline, Kabir and the course page are made up for this video. The page is a local demo built and tested for it.\n- The video playing inside the player is this channel's own video, How to Animate SVG, so there's no question about permission to embed it.\n- The page runs in Chromium inside a rebuild of Chrome's dark window. DevTools, Chrome's view-source page and the Terminal are rebuilt from captures of the real tools (the Terminal look is a rebuild, not a capture of macOS Terminal).\n- The diagrams and illustrations were drawn for this video.\n\nMore from this channel\n- How to Animate SVG: No Library, No GIF, Just Code (the video in the player): https://youtu.be/3UcerFHHT8o\n- requestAnimationFrame vs GSAP Ticker: Render Loops Explained: https://youtu.be/S5DIzJYLilE\n- New HTML and CSS Features: Write Less JavaScript: https://youtu.be/JL4M6u7xPzU\n\nPixel Grid UI: frontend lessons for developers, one idea at a time.\nMusic: World War Outerspace by Audio Hertz\n\n#JavaScript #WebDevelopment #YouTubeAPI",
//                 "thumbnails": {
//                     "default": {
//                         "url": "https://i.ytimg.com/vi/Z31OaWv3jIs/default.jpg",
//                         "width": 120,
//                         "height": 90
//                     },
//                     "medium": {
//                         "url": "https://i.ytimg.com/vi/Z31OaWv3jIs/mqdefault.jpg",
//                         "width": 320,
//                         "height": 180
//                     },
//                     "high": {
//                         "url": "https://i.ytimg.com/vi/Z31OaWv3jIs/hqdefault.jpg",
//                         "width": 480,
//                         "height": 360
//                     },
//                     "standard": {
//                         "url": "https://i.ytimg.com/vi/Z31OaWv3jIs/sddefault.jpg",
//                         "width": 640,
//                         "height": 480
//                     },
//                     "maxres": {
//                         "url": "https://i.ytimg.com/vi/Z31OaWv3jIs/maxresdefault.jpg",
//                         "width": 1280,
//                         "height": 720
//                     },
//                     "uhd": {
//                         "url": "https://i.ytimg.com/vi/Z31OaWv3jIs/uhddefault.jpg",
//                         "width": 3840,
//                         "height": 2160
//                     }
//                 },
//                 "channelTitle": "Pixel Grid UI",
//                 "tags": [
//                     "YT.Player",
//                     "api key security",
//                     "custom video player javascript",
//                     "custom youtube player",
//                     "custom youtube video player",
//                     "embed youtube video custom controls",
//                     "javascript tutorial",
//                     "onStateChange",
//                     "requestAnimationFrame",
//                     "seekTo",
//                     "youtube api javascript",
//                     "youtube api key",
//                     "youtube api tutorial",
//                     "youtube data api",
//                     "youtube data api v3",
//                     "youtube embed api",
//                     "youtube iframe api",
//                     "youtube iframe player api",
//                     "youtube player api",
//                     "youtube player api javascript"
//                 ],
//                 "categoryId": "27",
//                 "liveBroadcastContent": "none",
//                 "defaultLanguage": "en",
//                 "localized": {
//                     "title": "YouTube Won't Let You Do This With Its Player (Here's the Workaround)",
//                     "description": "Learn the YouTube IFrame API by building a custom YouTube player with JavaScript. On Stackline, a small site for frontend courses, Kabir puts his own controls under a real YouTube video: play and pause, a seek bar that shows the loaded range, the time, volume and mute, playback speed, chapters, keyboard shortcuts, full screen and error messages. Then a little of the YouTube Data API v3 fetches the title, the length and the chapters, with the API key kept on a small Node server instead of in the page.\n\nYou'll also see what the YouTube Player API can't do anymore (no caption on/off switch, no setPlaybackQuality, modestbranding and showinfo do nothing) and YouTube's rules for custom players: nothing on top of the player, its logo and links stay visible, and at least 200 by 200 pixels.\n\nWhat you'll learn:\n- why a plain embed iframe can't talk to your page (origins), and how the API works through it\n- loading youtube.com/iframe_api, onYouTubeIframeAPIReady and new YT.Player\n- playerVars: controls, disablekb, playsinline, rel and origin (and why enablejsapi is already added)\n- onReady and onStateChange: the click asks, the event answers\n- no timeupdate event: polling getCurrentTime with requestAnimationFrame\n- a seek bar with getVideoLoadedFraction, and seekTo with allowSeekAhead false while dragging, true on release\n- setVolume, mute, unMute, isMuted and getVolume\n- getAvailablePlaybackRates, setPlaybackRate and onPlaybackRateChange\n- keyboard shortcuts that stay quiet in inputs, and full screen on your own wrapper\n- onError codes 100, 101 and 150, and one honest message\n- YouTube Data API videos.list: snippet and contentDetails, quota, and an API key that never reaches the page\n- turning PT8M35S into seconds and description timestamps into chapters\n- API key restrictions, and chapter buttons that seek the player\n\nThe homework is in the pinned comment.\n\nChapters\n0:00 A custom YouTube player on Stackline\n1:06 The plain embed: an iframe your page can't control\n1:38 Origins, and a remote through the glass\n2:06 Load the IFrame Player API and create the player\n2:56 playerVars: controls, disablekb, playsinline, rel, origin\n3:38 YouTube's rules for custom players\n4:12 onReady and onStateChange\n5:10 No timeupdate: polling with requestAnimationFrame\n6:11 The seek bar: loaded range and seekTo\n7:10 Volume and mute\n7:28 Playback speed and onPlaybackRateChange\n8:08 What the API can't do: quality and captions\n8:38 Keyboard shortcuts and full screen\n9:19 Errors: onError codes\n9:43 YouTube Data API v3: videos.list\n10:18 Keep the API key on a server\n10:52 Duration and chapters from the description\n11:30 Key restrictions, and what was tested\n11:54 Chapters in the page\n12:19 The finished player\n12:40 Homework: resume where you left off\n\nWhat was tested\nEvery player result in the video ran against YouTube's real IFrame Player API in Chromium, and the values on screen were measured there (122 new getCurrentTime values in 122 frames, eight playback rates, 1.3 accepted, volume 40 kept while muted, error 150 for a made-up video ID). The Data API part ran against a saved response in the same shape as YouTube's, because no real API key was used: the parsing and the three fields were tested, the live call to googleapis.com was not.\n\nSources\n- YouTube IFrame Player API reference: https://developers.google.com/youtube/iframe_api_reference\n- YouTube embedded player parameters: https://developers.google.com/youtube/player_parameters\n- YouTube API Services Developer Policies: https://developers.google.com/youtube/terms/developer-policies\n- YouTube Data API, videos.list: https://developers.google.com/youtube/v3/docs/videos/list\n- YouTube Data API quota: https://developers.google.com/youtube/v3/determine_quota_cost\n- API key best practices (Google Cloud): https://cloud.google.com/docs/authentication/api-keys-use\n- Video chapters (YouTube Help): https://support.google.com/youtube/answer/9884579\n\nAbout what you see\n- Stackline, Kabir and the course page are made up for this video. The page is a local demo built and tested for it.\n- The video playing inside the player is this channel's own video, How to Animate SVG, so there's no question about permission to embed it.\n- The page runs in Chromium inside a rebuild of Chrome's dark window. DevTools, Chrome's view-source page and the Terminal are rebuilt from captures of the real tools (the Terminal look is a rebuild, not a capture of macOS Terminal).\n- The diagrams and illustrations were drawn for this video.\n\nMore from this channel\n- How to Animate SVG: No Library, No GIF, Just Code (the video in the player): https://youtu.be/3UcerFHHT8o\n- requestAnimationFrame vs GSAP Ticker: Render Loops Explained: https://youtu.be/S5DIzJYLilE\n- New HTML and CSS Features: Write Less JavaScript: https://youtu.be/JL4M6u7xPzU\n\nPixel Grid UI: frontend lessons for developers, one idea at a time.\nMusic: World War Outerspace by Audio Hertz\n\n#JavaScript #WebDevelopment #YouTubeAPI"
//                 }
//             },
//             "contentDetails": {
//                 "duration": "PT13M4S",
//                 "dimension": "2d",
//                 "definition": "hd",
//                 "caption": "true",
//                 "licensedContent": true,
//                 "contentRating": {},
//                 "projection": "rectangular"
//             },
//             "statistics": {
//                 "viewCount": "460",
//                 "likeCount": "10",
//                 "favoriteCount": "0",
//                 "commentCount": "2"
//             }
//         },
//         {
//             "kind": "youtube#video",
//             "etag": "ktcVzez_7tE7xI1hQnb33xTq20Q",
//             "id": "Z31OaWv3jIs",
//             "snippet": {
//                 "publishedAt": "2026-11-13T16:11:29Z",
//                 "channelId": "UCUwOWMjzvIY0_NmmwyMtKzw",
//                 "title": "YouTube Won't Let You Do This With Its Player (Here's the Workaround)",
//                 "description": "Learn the YouTube IFrame API by building a custom YouTube player with JavaScript. On Stackline, a small site for frontend courses, Kabir puts his own controls under a real YouTube video: play and pause, a seek bar that shows the loaded range, the time, volume and mute, playback speed, chapters, keyboard shortcuts, full screen and error messages. Then a little of the YouTube Data API v3 fetches the title, the length and the chapters, with the API key kept on a small Node server instead of in the page.\n\nYou'll also see what the YouTube Player API can't do anymore (no caption on/off switch, no setPlaybackQuality, modestbranding and showinfo do nothing) and YouTube's rules for custom players: nothing on top of the player, its logo and links stay visible, and at least 200 by 200 pixels.\n\nWhat you'll learn:\n- why a plain embed iframe can't talk to your page (origins), and how the API works through it\n- loading youtube.com/iframe_api, onYouTubeIframeAPIReady and new YT.Player\n- playerVars: controls, disablekb, playsinline, rel and origin (and why enablejsapi is already added)\n- onReady and onStateChange: the click asks, the event answers\n- no timeupdate event: polling getCurrentTime with requestAnimationFrame\n- a seek bar with getVideoLoadedFraction, and seekTo with allowSeekAhead false while dragging, true on release\n- setVolume, mute, unMute, isMuted and getVolume\n- getAvailablePlaybackRates, setPlaybackRate and onPlaybackRateChange\n- keyboard shortcuts that stay quiet in inputs, and full screen on your own wrapper\n- onError codes 100, 101 and 150, and one honest message\n- YouTube Data API videos.list: snippet and contentDetails, quota, and an API key that never reaches the page\n- turning PT8M35S into seconds and description timestamps into chapters\n- API key restrictions, and chapter buttons that seek the player\n\nThe homework is in the pinned comment.\n\nChapters\n0:00 A custom YouTube player on Stackline\n1:06 The plain embed: an iframe your page can't control\n1:38 Origins, and a remote through the glass\n2:06 Load the IFrame Player API and create the player\n2:56 playerVars: controls, disablekb, playsinline, rel, origin\n3:38 YouTube's rules for custom players\n4:12 onReady and onStateChange\n5:10 No timeupdate: polling with requestAnimationFrame\n6:11 The seek bar: loaded range and seekTo\n7:10 Volume and mute\n7:28 Playback speed and onPlaybackRateChange\n8:08 What the API can't do: quality and captions\n8:38 Keyboard shortcuts and full screen\n9:19 Errors: onError codes\n9:43 YouTube Data API v3: videos.list\n10:18 Keep the API key on a server\n10:52 Duration and chapters from the description\n11:30 Key restrictions, and what was tested\n11:54 Chapters in the page\n12:19 The finished player\n12:40 Homework: resume where you left off\n\nWhat was tested\nEvery player result in the video ran against YouTube's real IFrame Player API in Chromium, and the values on screen were measured there (122 new getCurrentTime values in 122 frames, eight playback rates, 1.3 accepted, volume 40 kept while muted, error 150 for a made-up video ID). The Data API part ran against a saved response in the same shape as YouTube's, because no real API key was used: the parsing and the three fields were tested, the live call to googleapis.com was not.\n\nSources\n- YouTube IFrame Player API reference: https://developers.google.com/youtube/iframe_api_reference\n- YouTube embedded player parameters: https://developers.google.com/youtube/player_parameters\n- YouTube API Services Developer Policies: https://developers.google.com/youtube/terms/developer-policies\n- YouTube Data API, videos.list: https://developers.google.com/youtube/v3/docs/videos/list\n- YouTube Data API quota: https://developers.google.com/youtube/v3/determine_quota_cost\n- API key best practices (Google Cloud): https://cloud.google.com/docs/authentication/api-keys-use\n- Video chapters (YouTube Help): https://support.google.com/youtube/answer/9884579\n\nAbout what you see\n- Stackline, Kabir and the course page are made up for this video. The page is a local demo built and tested for it.\n- The video playing inside the player is this channel's own video, How to Animate SVG, so there's no question about permission to embed it.\n- The page runs in Chromium inside a rebuild of Chrome's dark window. DevTools, Chrome's view-source page and the Terminal are rebuilt from captures of the real tools (the Terminal look is a rebuild, not a capture of macOS Terminal).\n- The diagrams and illustrations were drawn for this video.\n\nMore from this channel\n- How to Animate SVG: No Library, No GIF, Just Code (the video in the player): https://youtu.be/3UcerFHHT8o\n- requestAnimationFrame vs GSAP Ticker: Render Loops Explained: https://youtu.be/S5DIzJYLilE\n- New HTML and CSS Features: Write Less JavaScript: https://youtu.be/JL4M6u7xPzU\n\nPixel Grid UI: frontend lessons for developers, one idea at a time.\nMusic: World War Outerspace by Audio Hertz\n\n#JavaScript #WebDevelopment #YouTubeAPI",
//                 "thumbnails": {
//                     "default": {
//                         "url": "https://i.ytimg.com/vi/Z31OaWv3jIs/default.jpg",
//                         "width": 120,
//                         "height": 90
//                     },
//                     "medium": {
//                         "url": "https://i.ytimg.com/vi/Z31OaWv3jIs/mqdefault.jpg",
//                         "width": 320,
//                         "height": 180
//                     },
//                     "high": {
//                         "url": "https://i.ytimg.com/vi/Z31OaWv3jIs/hqdefault.jpg",
//                         "width": 480,
//                         "height": 360
//                     },
//                     "standard": {
//                         "url": "https://i.ytimg.com/vi/Z31OaWv3jIs/sddefault.jpg",
//                         "width": 640,
//                         "height": 480
//                     },
//                     "maxres": {
//                         "url": "https://i.ytimg.com/vi/Z31OaWv3jIs/maxresdefault.jpg",
//                         "width": 1280,
//                         "height": 720
//                     },
//                     "uhd": {
//                         "url": "https://i.ytimg.com/vi/Z31OaWv3jIs/uhddefault.jpg",
//                         "width": 3840,
//                         "height": 2160
//                     }
//                 },
//                 "channelTitle": "Pixel Grid UI",
//                 "tags": [
//                     "YT.Player",
//                     "api key security",
//                     "custom video player javascript",
//                     "custom youtube player",
//                     "custom youtube video player",
//                     "embed youtube video custom controls",
//                     "javascript tutorial",
//                     "onStateChange",
//                     "requestAnimationFrame",
//                     "seekTo",
//                     "youtube api javascript",
//                     "youtube api key",
//                     "youtube api tutorial",
//                     "youtube data api",
//                     "youtube data api v3",
//                     "youtube embed api",
//                     "youtube iframe api",
//                     "youtube iframe player api",
//                     "youtube player api",
//                     "youtube player api javascript"
//                 ],
//                 "categoryId": "27",
//                 "liveBroadcastContent": "none",
//                 "defaultLanguage": "en",
//                 "localized": {
//                     "title": "YouTube Won't Let You Do This With Its Player (Here's the Workaround)",
//                     "description": "Learn the YouTube IFrame API by building a custom YouTube player with JavaScript. On Stackline, a small site for frontend courses, Kabir puts his own controls under a real YouTube video: play and pause, a seek bar that shows the loaded range, the time, volume and mute, playback speed, chapters, keyboard shortcuts, full screen and error messages. Then a little of the YouTube Data API v3 fetches the title, the length and the chapters, with the API key kept on a small Node server instead of in the page.\n\nYou'll also see what the YouTube Player API can't do anymore (no caption on/off switch, no setPlaybackQuality, modestbranding and showinfo do nothing) and YouTube's rules for custom players: nothing on top of the player, its logo and links stay visible, and at least 200 by 200 pixels.\n\nWhat you'll learn:\n- why a plain embed iframe can't talk to your page (origins), and how the API works through it\n- loading youtube.com/iframe_api, onYouTubeIframeAPIReady and new YT.Player\n- playerVars: controls, disablekb, playsinline, rel and origin (and why enablejsapi is already added)\n- onReady and onStateChange: the click asks, the event answers\n- no timeupdate event: polling getCurrentTime with requestAnimationFrame\n- a seek bar with getVideoLoadedFraction, and seekTo with allowSeekAhead false while dragging, true on release\n- setVolume, mute, unMute, isMuted and getVolume\n- getAvailablePlaybackRates, setPlaybackRate and onPlaybackRateChange\n- keyboard shortcuts that stay quiet in inputs, and full screen on your own wrapper\n- onError codes 100, 101 and 150, and one honest message\n- YouTube Data API videos.list: snippet and contentDetails, quota, and an API key that never reaches the page\n- turning PT8M35S into seconds and description timestamps into chapters\n- API key restrictions, and chapter buttons that seek the player\n\nThe homework is in the pinned comment.\n\nChapters\n0:00 A custom YouTube player on Stackline\n1:06 The plain embed: an iframe your page can't control\n1:38 Origins, and a remote through the glass\n2:06 Load the IFrame Player API and create the player\n2:56 playerVars: controls, disablekb, playsinline, rel, origin\n3:38 YouTube's rules for custom players\n4:12 onReady and onStateChange\n5:10 No timeupdate: polling with requestAnimationFrame\n6:11 The seek bar: loaded range and seekTo\n7:10 Volume and mute\n7:28 Playback speed and onPlaybackRateChange\n8:08 What the API can't do: quality and captions\n8:38 Keyboard shortcuts and full screen\n9:19 Errors: onError codes\n9:43 YouTube Data API v3: videos.list\n10:18 Keep the API key on a server\n10:52 Duration and chapters from the description\n11:30 Key restrictions, and what was tested\n11:54 Chapters in the page\n12:19 The finished player\n12:40 Homework: resume where you left off\n\nWhat was tested\nEvery player result in the video ran against YouTube's real IFrame Player API in Chromium, and the values on screen were measured there (122 new getCurrentTime values in 122 frames, eight playback rates, 1.3 accepted, volume 40 kept while muted, error 150 for a made-up video ID). The Data API part ran against a saved response in the same shape as YouTube's, because no real API key was used: the parsing and the three fields were tested, the live call to googleapis.com was not.\n\nSources\n- YouTube IFrame Player API reference: https://developers.google.com/youtube/iframe_api_reference\n- YouTube embedded player parameters: https://developers.google.com/youtube/player_parameters\n- YouTube API Services Developer Policies: https://developers.google.com/youtube/terms/developer-policies\n- YouTube Data API, videos.list: https://developers.google.com/youtube/v3/docs/videos/list\n- YouTube Data API quota: https://developers.google.com/youtube/v3/determine_quota_cost\n- API key best practices (Google Cloud): https://cloud.google.com/docs/authentication/api-keys-use\n- Video chapters (YouTube Help): https://support.google.com/youtube/answer/9884579\n\nAbout what you see\n- Stackline, Kabir and the course page are made up for this video. The page is a local demo built and tested for it.\n- The video playing inside the player is this channel's own video, How to Animate SVG, so there's no question about permission to embed it.\n- The page runs in Chromium inside a rebuild of Chrome's dark window. DevTools, Chrome's view-source page and the Terminal are rebuilt from captures of the real tools (the Terminal look is a rebuild, not a capture of macOS Terminal).\n- The diagrams and illustrations were drawn for this video.\n\nMore from this channel\n- How to Animate SVG: No Library, No GIF, Just Code (the video in the player): https://youtu.be/3UcerFHHT8o\n- requestAnimationFrame vs GSAP Ticker: Render Loops Explained: https://youtu.be/S5DIzJYLilE\n- New HTML and CSS Features: Write Less JavaScript: https://youtu.be/JL4M6u7xPzU\n\nPixel Grid UI: frontend lessons for developers, one idea at a time.\nMusic: World War Outerspace by Audio Hertz\n\n#JavaScript #WebDevelopment #YouTubeAPI"
//                 }
//             },
//             "contentDetails": {
//                 "duration": "PT13M4S",
//                 "dimension": "2d",
//                 "definition": "hd",
//                 "caption": "true",
//                 "licensedContent": true,
//                 "contentRating": {},
//                 "projection": "rectangular"
//             },
//             "statistics": {
//                 "viewCount": "460",
//                 "likeCount": "10",
//                 "favoriteCount": "0",
//                 "commentCount": "2"
//             }
//         }
//     ],
//     "pageInfo": {
//         "totalResults": 2,
//         "resultsPerPage": 2
//     }
// }
