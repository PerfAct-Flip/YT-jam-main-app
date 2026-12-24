import { z } from "zod";

/**
 * Standard 11-character YouTube video ID.
 */
export const videoIdSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{11}$/, "Invalid YouTube video ID");

/**
 * Single parsed chapter entry from a video description.
 */
export const videoChapterSchema = z.object({
  start: z.number().int().nonnegative(),
  title: z.string().trim().min(1),
});

/**
 * Core video metadata returned by the YouTube service.
 */
export const videoDetailSchema = z.object({
  title: z.string().trim().min(1),
  duration: z.number().int().nonnegative(),
  chapters: z.array(videoChapterSchema),
});

/**
 * Wire payload returned by GET /api/v1/videos/:id.
 */
export const videoDetailResponseSchema = videoDetailSchema.extend({
  videoId: videoIdSchema,
});

/**
 * Optional startup/runtime validation for server env vars.
 */
export const serverEnvSchema = z.object({
  YOUTUBE_API_KEY: z.string().trim().min(1, "Missing YOUTUBE_API_KEY"),
  PORT: z.coerce.number().int().positive().default(3000),
});

export type VideoChapter = z.infer<typeof videoChapterSchema>;
export type VideoDetail = z.infer<typeof videoDetailSchema>;
export type VideoDetailResponse = z.infer<typeof videoDetailResponseSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;