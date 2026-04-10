import type { VideoInfo } from "@/types";

/** Extract video ID from a YouTube URL */
export function getVideoId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

/** Check if current page is a YouTube video page */
export function isVideoPage(): boolean {
  return window.location.pathname === "/watch";
}

/** Get the YouTube video player element */
export function getPlayer(): HTMLVideoElement | null {
  return document.querySelector("video.html5-main-video");
}

/** Get current video info from the page DOM */
export function getVideoInfo(): VideoInfo | null {
  const videoId = getVideoId(window.location.href);
  if (!videoId) return null;

  const titleEl = document.querySelector(
    "yt-formatted-string.style-scope.ytd-watch-metadata"
  ) as HTMLElement;
  const channelEl = document.querySelector(
    "ytd-channel-name yt-formatted-string a"
  ) as HTMLAnchorElement;
  const player = getPlayer();

  const title = titleEl?.textContent?.trim() || "Unknown Title";
  const channelName = channelEl?.textContent?.trim() || "Unknown Channel";
  const channelId = channelEl?.href?.split("/").pop() || "";
  const duration = player?.duration || 0;
  const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  return { videoId, title, channelName, channelId, duration, thumbnailUrl };
}

/** Format seconds to MM:SS or HH:MM:SS */
export function formatTimestamp(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Seek the YouTube player to a specific time */
export function seekTo(seconds: number): void {
  const player = getPlayer();
  if (player) {
    player.currentTime = seconds;
  }
}
