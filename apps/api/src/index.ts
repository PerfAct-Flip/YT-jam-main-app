import express, { type Express, type Request, type Response, type Router } from 'express';
import cors from "cors";
import {
  videoDetailResponseSchema,
  videoIdSchema,
  type VideoDetailResponse,
} from "@workspace/shared";
import { getVideoDetail } from './services/youtube';

const app: Express = express();
const router: Router = express.Router();
const port = 3000;
const baseURL = '/api/v1';



app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",") ?? ["http://localhost:5173", "http://localhost:3001"],
    credentials: true,
  })
);
app.use(express.json());
router.get('/health', (req: Request, res: Response) => {
  res.json({ ok: true, mount: req.baseUrl }); // Returns "/api/v1"
});

router.get('/videos/:id', async (req: Request<{ id: string }>, res: Response) => {
  const parsedId = videoIdSchema.safeParse(req.params.id);
  if (!parsedId.success) {
    return res.status(400).json({ error: "Invalid YouTube video ID" });
  }

  const id = parsedId.data;

  try {
    const detail = await getVideoDetail(id);
    if (!detail) {
      return res.status(404).json({ error: "Video not found" });
    }
    const payload: VideoDetailResponse = videoDetailResponseSchema.parse({
      videoId: id,
      ...detail,
    });

    return res.json(payload);

  } catch (error) {
    console.error(`Error fetching video ${id}:`, error);
    return res.status(500).json({ error: "Failed to fetch video details" });
  }
});

// Mount the router at the baseURL
app.use(baseURL, router);

app.listen(port, () => {
  console.log(`App listening on port ${port}`);
});


// SAMPLE RESPONSE @ /api/v1/videos/id 
// {
//     "videoId": "Z31OaWv3jIs",
//     "title": "YouTube Won't Let You Do This With Its Player (Here's the Workaround)",
//     "duration": 784,
//     "chapters": [
//         {
//             "start": 0,
//             "title": "A custom YouTube player on Stackline"
//         },
//         {
//             "start": 66,
//             "title": "The plain embed: an iframe your page can't control"
//         },
//         {
//             "start": 98,
//             "title": "Origins, and a remote through the glass"
//         },
//         {
//             "start": 126,
//             "title": "Load the IFrame Player API and create the player"
//         },
//         {
//             "start": 176,
//             "title": "playerVars: controls, disablekb, playsinline, rel, origin"
//         },
//         {
//             "start": 218,
//             "title": "YouTube's rules for custom players"
//         },
//         {
//             "start": 252,
//             "title": "onReady and onStateChange"
//         },
//         {
//             "start": 310,
//             "title": "No timeupdate: polling with requestAnimationFrame"
//         },
//         {
//             "start": 371,
//             "title": "The seek bar: loaded range and seekTo"
//         },
//         {
//             "start": 430,
//             "title": "Volume and mute"
//         },
//         {
//             "start": 448,
//             "title": "Playback speed and onPlaybackRateChange"
//         },
//         {
//             "start": 488,
//             "title": "What the API can't do: quality and captions"
//         },
//         {
//             "start": 518,
//             "title": "Keyboard shortcuts and full screen"
//         },
//         {
//             "start": 559,
//             "title": "Errors: onError codes"
//         },
//         {
//             "start": 583,
//             "title": "YouTube Data API v3: videos.list"
//         },
//         {
//             "start": 618,
//             "title": "Keep the API key on a server"
//         },
//         {
//             "start": 652,
//             "title": "Duration and chapters from the description"
//         },
//         {
//             "start": 690,
//             "title": "Key restrictions, and what was tested"
//         },
//         {
//             "start": 714,
//             "title": "Chapters in the page"
//         },
//         {
//             "start": 739,
//             "title": "The finished player"
//         },
//         {
//             "start": 760,
//             "title": "Homework: resume where you left off"
//         }
//     ]
// }