import { getShowcaseVideos } from "@/lib/showcase-videos";
import { VideoRail } from "./VideoRail";

/** Upright clips managed in admin. No clips, no section. */
export async function VideoShowcase({ instagram }: { instagram?: string | null }) {
  const videos = await getShowcaseVideos();
  if (videos.length === 0) return null;
  return <VideoRail videos={videos} instagram={instagram || null} />;
}
