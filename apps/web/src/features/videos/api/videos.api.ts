import { apiClient } from "@/lib/api";
import {
  videoDetailResponseSchema,
  type VideoDetailResponse,
} from "@workspace/shared";

export const getVideoDetail = async (
  id: string
): Promise<VideoDetailResponse> => {
  const { data } = await apiClient.get(`/videos/${id}`);
  return videoDetailResponseSchema.parse(data);
};