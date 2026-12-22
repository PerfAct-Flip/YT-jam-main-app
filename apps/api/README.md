# YouTube Video Detail API

A lightweight TypeScript service/endpoint that fetches video metadata(**title**), duration, and parsed chapter timestamps from the **YouTube Data API v3**.

## Features

- Fetches video details (`snippet`, `contentDetails`) using `videos.list`.
- Converts ISO 8601 YouTube durations (e.g., `PT4M13S`, `P1DT2H30M`) into total seconds.
- Extracts video chapters from the video description (`MM:SS` / `H:MM:SS` formats) into `{ start, title }` objects.


## Endpoints 
- `/api/v1/health` - check api health
- `/api/v1/videos/:id` - get video detail