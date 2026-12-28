import { apiClient } from "@/lib/api";
import {
  useQuery,
} from "@tanstack/react-query";
import {
  videoDetailResponseSchema,
  type VideoDetailResponse,
} from "@workspace/shared";

export const useVideoDetail = (videoId : string) => {
  return useQuery({
    queryKey: ["videoDetail", videoId],
    enabled: Boolean(videoId),
    queryFn: async ({ signal }): Promise<VideoDetailResponse> => {
      const { data } = await apiClient.get(`/videos/${videoId}`, { signal });
      return videoDetailResponseSchema.parse(data);
    },
  });
};