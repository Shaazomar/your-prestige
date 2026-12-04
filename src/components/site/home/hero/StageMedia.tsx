"use client";

import { useState } from "react";
import Image from "next/image";
import { parseVideoUrl } from "./HeroVideo";

const DEFAULT_FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop";

/**
 * The homepage hero's media, framed as a full-width stage. Plays exactly the
 * same source the CMS sets (native file, YouTube or Vimeo, with the poster as
 * fallback) and the same playback rules as `OrganicVideoShape`; only the
 * frame around it differs.
 */
export function StageMedia({ posterImage, videoSrc }: { posterImage: string; videoSrc?: string }) {
  const [videoError, setVideoError] = useState(false);
  const [imgSrc, setImgSrc] = useState(posterImage || DEFAULT_FALLBACK_IMAGE);
  const videoInfo = parseVideoUrl(videoSrc);
  const showVideo = videoInfo.type !== "none" && !videoError;

  return (
    <div className="absolute inset-0">
      {!showVideo && (
        <Image
          src={imgSrc}
          alt="Prestige showroom"
          fill
          priority
          sizes="100vw"
          onError={() => setImgSrc(DEFAULT_FALLBACK_IMAGE)}
          className="object-cover object-center"
        />
      )}

      {videoInfo.type === "native" && !videoError && (
        <video
          src={videoInfo.backgroundEmbedUrl!}
          poster={posterImage || undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onError={() => setVideoError(true)}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      )}

      {(videoInfo.type === "youtube" || videoInfo.type === "vimeo") && (
        // Cover-fit an embed: oversize a 16:9 frame so it always fills the stage.
        <iframe
          src={videoInfo.backgroundEmbedUrl!}
          title="Background video"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[56.25vw] min-h-full w-[177.78vh] min-w-full -translate-x-1/2 -translate-y-1/2 border-0"
          allow="autoplay; encrypted-media"
        />
      )}
    </div>
  );
}
