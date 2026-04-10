import { db } from "./db";
import type { WatchHistoryEntry, VideoInfo } from "@/types";

export async function trackVideo(info: VideoInfo): Promise<WatchHistoryEntry> {
  const existing = await db.history
    .where("videoId")
    .equals(info.videoId)
    .last();

  if (existing) {
    await db.history.update(existing.id, {
      watchedAt: Date.now(),
      videoTitle: info.title,
    });
    return { ...existing, watchedAt: Date.now() };
  }

  const entry: WatchHistoryEntry = {
    id: crypto.randomUUID(),
    videoId: info.videoId,
    videoTitle: info.title,
    channelName: info.channelName,
    channelId: info.channelId,
    duration: info.duration,
    watchedDuration: 0,
    watchedPercent: 0,
    thumbnailUrl: info.thumbnailUrl,
    watchedAt: Date.now(),
  };
  await db.history.add(entry);
  return entry;
}

export async function updateWatchProgress(
  videoId: string,
  currentTime: number
): Promise<void> {
  const entry = await db.history
    .where("videoId")
    .equals(videoId)
    .last();

  if (entry && entry.duration > 0) {
    const watchedPercent = Math.round((currentTime / entry.duration) * 100);
    await db.history.update(entry.id, {
      watchedDuration: Math.max(entry.watchedDuration, currentTime),
      watchedPercent: Math.max(entry.watchedPercent, watchedPercent),
    });
  }
}

export interface HistoryFilters {
  query?: string;
  channel?: string;
  dateRange?: "today" | "week" | "month" | "all";
  duration?: "short" | "medium" | "long" | "all";    // <4min, 4-20min, >20min
  completion?: "finished" | "started" | "abandoned" | "all"; // >90%, 10-90%, <10%
  sortBy?: "date" | "duration" | "completion";
  limit?: number;
}

export async function getHistory(options?: HistoryFilters): Promise<WatchHistoryEntry[]> {
  let results = await db.history.orderBy("watchedAt").reverse().toArray();

  if (options?.query) {
    const lower = options.query.toLowerCase();
    results = results.filter(
      (e) =>
        e.videoTitle.toLowerCase().includes(lower) ||
        e.channelName.toLowerCase().includes(lower)
    );
  }

  if (options?.channel) {
    const lower = options.channel.toLowerCase();
    results = results.filter(
      (e) => e.channelName.toLowerCase().includes(lower)
    );
  }

  // Date range filter
  if (options?.dateRange && options.dateRange !== "all") {
    const now = Date.now();
    let cutoff = 0;
    switch (options.dateRange) {
      case "today":
        cutoff = now - 24 * 60 * 60 * 1000;
        break;
      case "week":
        cutoff = now - 7 * 24 * 60 * 60 * 1000;
        break;
      case "month":
        cutoff = now - 30 * 24 * 60 * 60 * 1000;
        break;
    }
    results = results.filter((e) => e.watchedAt >= cutoff);
  }

  // Duration filter
  if (options?.duration && options.duration !== "all") {
    switch (options.duration) {
      case "short":
        results = results.filter((e) => e.duration < 240);
        break;
      case "medium":
        results = results.filter((e) => e.duration >= 240 && e.duration <= 1200);
        break;
      case "long":
        results = results.filter((e) => e.duration > 1200);
        break;
    }
  }

  // Completion filter
  if (options?.completion && options.completion !== "all") {
    switch (options.completion) {
      case "finished":
        results = results.filter((e) => e.watchedPercent >= 90);
        break;
      case "started":
        results = results.filter((e) => e.watchedPercent >= 10 && e.watchedPercent < 90);
        break;
      case "abandoned":
        results = results.filter((e) => e.watchedPercent < 10);
        break;
    }
  }

  // Sort
  if (options?.sortBy) {
    switch (options.sortBy) {
      case "date":
        // Already sorted by date
        break;
      case "duration":
        results.sort((a, b) => b.duration - a.duration);
        break;
      case "completion":
        results.sort((a, b) => b.watchedPercent - a.watchedPercent);
        break;
    }
  }

  if (options?.limit) {
    results = results.slice(0, options.limit);
  }

  return results;
}

/** Get unique channels from history for filter dropdown */
export async function getChannels(): Promise<string[]> {
  const all = await db.history.toArray();
  const channels = new Set(all.map((e) => e.channelName));
  return Array.from(channels).sort();
}

/** Get total watch time stats */
export async function getWatchStats(dateRange?: "today" | "week" | "month" | "all"): Promise<{
  totalVideos: number;
  totalWatchTime: number;
  finishedCount: number;
}> {
  let results = await db.history.toArray();

  if (dateRange && dateRange !== "all") {
    const now = Date.now();
    let cutoff = 0;
    switch (dateRange) {
      case "today": cutoff = now - 24 * 60 * 60 * 1000; break;
      case "week": cutoff = now - 7 * 24 * 60 * 60 * 1000; break;
      case "month": cutoff = now - 30 * 24 * 60 * 60 * 1000; break;
    }
    results = results.filter((e) => e.watchedAt >= cutoff);
  }

  return {
    totalVideos: results.length,
    totalWatchTime: results.reduce((sum, e) => sum + e.watchedDuration, 0),
    finishedCount: results.filter((e) => e.watchedPercent >= 90).length,
  };
}

export async function getHistoryCount(): Promise<number> {
  return db.history.count();
}
