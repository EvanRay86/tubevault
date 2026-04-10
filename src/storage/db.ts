import Dexie, { type Table } from "dexie";
import type { VideoNote, WatchHistoryEntry } from "@/types";

class TubeVaultDB extends Dexie {
  notes!: Table<VideoNote, string>;
  history!: Table<WatchHistoryEntry, string>;

  constructor() {
    super("TubeVaultDB");
    this.version(1).stores({
      notes: "id, videoId, channelId, createdAt, *tags",
      history: "id, videoId, channelId, watchedAt, watchedPercent",
    });
  }
}

export const db = new TubeVaultDB();
