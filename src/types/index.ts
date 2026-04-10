export interface VideoNote {
  id: string;
  videoId: string;
  videoTitle: string;
  channelName: string;
  channelId: string;
  timestamp: number;
  text: string;
  createdAt: number;
  updatedAt: number;
  tags?: string[];
}

export interface WatchHistoryEntry {
  id: string;
  videoId: string;
  videoTitle: string;
  channelName: string;
  channelId: string;
  duration: number;
  watchedDuration: number;
  watchedPercent: number;
  thumbnailUrl: string;
  watchedAt: number;
  tags?: string[];
}

export interface VideoInfo {
  videoId: string;
  title: string;
  channelName: string;
  channelId: string;
  duration: number;
  thumbnailUrl: string;
}

export type MessageAction =
  | { type: "ADD_NOTE"; payload: Omit<VideoNote, "id" | "createdAt" | "updatedAt"> }
  | { type: "GET_NOTES"; payload: { videoId: string } }
  | { type: "GET_ALL_NOTES" }
  | { type: "DELETE_NOTE"; payload: { id: string } }
  | { type: "UPDATE_NOTE"; payload: { id: string; text: string } }
  | { type: "SEARCH_NOTES"; payload: { query: string } }
  | { type: "TRACK_VIDEO"; payload: VideoInfo }
  | { type: "UPDATE_WATCH_PROGRESS"; payload: { videoId: string; currentTime: number } }
  | { type: "GET_HISTORY"; payload?: { query?: string; channel?: string; dateRange?: string; duration?: string; completion?: string; sortBy?: string; limit?: number } }
  | { type: "GET_CHANNELS" }
  | { type: "GET_WATCH_STATS"; payload?: { dateRange?: string } }
  | { type: "OPEN_SIDE_PANEL" };
