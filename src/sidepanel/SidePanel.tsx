import { useState, useEffect } from "react";
import { WatchTimeDashboard } from "./WatchTimeDashboard";
import type { VideoNote, WatchHistoryEntry } from "@/types";

type Tab = "notes" | "history" | "dashboard";

interface WatchStats {
  totalVideos: number;
  totalWatchTime: number;
  finishedCount: number;
}

export function SidePanel() {
  const [activeTab, setActiveTab] = useState<Tab>("notes");
  const [notes, setNotes] = useState<VideoNote[]>([]);
  const [history, setHistory] = useState<WatchHistoryEntry[]>([]);
  const [channels, setChannels] = useState<string[]>([]);
  const [stats, setStats] = useState<WatchStats | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Filter state
  const [dateRange, setDateRange] = useState("all");
  const [duration, setDuration] = useState("all");
  const [completion, setCompletion] = useState("all");
  const [channelFilter, setChannelFilter] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (activeTab === "notes") loadNotes();
    if (activeTab === "history") {
      loadHistory();
      loadChannels();
      loadStats();
    }
  }, [activeTab]);

  // Reload history when filters change
  useEffect(() => {
    if (activeTab === "history") {
      loadHistory();
      loadStats();
    }
  }, [dateRange, duration, completion, channelFilter, sortBy]);

  const loadNotes = () => {
    chrome.runtime.sendMessage({ type: "GET_ALL_NOTES" }, (result: VideoNote[]) => {
      if (result) setNotes(result);
    });
  };

  const loadHistory = () => {
    chrome.runtime.sendMessage(
      {
        type: "GET_HISTORY",
        payload: {
          query: searchQuery || undefined,
          channel: channelFilter || undefined,
          dateRange,
          duration,
          completion,
          sortBy,
          limit: 200,
        },
      },
      (result: WatchHistoryEntry[]) => {
        if (result) setHistory(result);
      }
    );
  };

  const loadChannels = () => {
    chrome.runtime.sendMessage({ type: "GET_CHANNELS" }, (result: string[]) => {
      if (result) setChannels(result);
    });
  };

  const loadStats = () => {
    chrome.runtime.sendMessage(
      { type: "GET_WATCH_STATS", payload: { dateRange } },
      (result: WatchStats) => {
        if (result) setStats(result);
      }
    );
  };

  const handleSearch = () => {
    if (activeTab === "notes") {
      if (!searchQuery.trim()) { loadNotes(); return; }
      chrome.runtime.sendMessage(
        { type: "SEARCH_NOTES", payload: { query: searchQuery } },
        (result: VideoNote[]) => { if (result) setNotes(result); }
      );
    } else {
      loadHistory();
    }
  };

  const openVideo = (videoId: string, timestamp?: number) => {
    const url = timestamp
      ? `https://www.youtube.com/watch?v=${videoId}&t=${Math.floor(timestamp)}s`
      : `https://www.youtube.com/watch?v=${videoId}`;
    chrome.tabs.create({ url });
  };

  const deleteNote = (id: string) => {
    chrome.runtime.sendMessage({ type: "DELETE_NOTE", payload: { id } }, () => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    });
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
    });
  };

  const notesByVideo = notes.reduce(
    (acc, note) => {
      if (!acc[note.videoId]) {
        acc[note.videoId] = { title: note.videoTitle, channel: note.channelName, notes: [] };
      }
      acc[note.videoId].notes.push(note);
      return acc;
    },
    {} as Record<string, { title: string; channel: string; notes: VideoNote[] }>
  );

  const activeFilterCount = [dateRange, duration, completion, channelFilter, sortBy]
    .filter((v) => v && v !== "all" && v !== "date" && v !== "")
    .length;

  return (
    <div className="h-screen flex flex-col bg-[#0f0f0f]">
      {/* Header */}
      <div className="p-4 border-b border-[#272727]">
        <h1 className="text-xl font-bold text-[#f1f1f1] mb-3">TubeVault</h1>

        {/* Tabs */}
        <div className="flex gap-1 bg-[#181818] rounded-lg p-1 mb-3">
          <button
            onClick={() => setActiveTab("notes")}
            className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-colors ${
              activeTab === "notes" ? "bg-[#f1f1f1] text-[#0f0f0f]" : "text-[#aaa] hover:text-white"
            }`}
          >
            Notes ({notes.length})
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-colors ${
              activeTab === "history" ? "bg-[#f1f1f1] text-[#0f0f0f]" : "text-[#aaa] hover:text-white"
            }`}
          >
            History ({history.length})
          </button>
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-colors ${
              activeTab === "dashboard" ? "bg-[#f1f1f1] text-[#0f0f0f]" : "text-[#aaa] hover:text-white"
            }`}
          >
            Dashboard
          </button>
        </div>

        {/* Search — hidden on dashboard tab */}
        {activeTab !== "dashboard" && <div className="flex gap-2">
          <input
            type="text"
            placeholder={activeTab === "notes" ? "Search notes..." : "Search videos..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="flex-1 bg-[#181818] border border-[#3f3f3f] rounded-full px-4 py-2 text-sm text-white placeholder-[#717171] outline-none focus:border-[#3ea6ff]"
          />
          <button
            onClick={handleSearch}
            className="bg-[#272727] hover:bg-[#3f3f3f] px-4 py-2 rounded-full text-sm font-medium transition-colors text-[#f1f1f1]"
          >
            Search
          </button>
        </div>}

        {/* History Filters */}
        {activeTab === "history" && (
          <div className="mt-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="text-sm text-[#3ea6ff] hover:text-[#6fc0ff] flex items-center gap-1"
            >
              Filters {activeFilterCount > 0 && (
                <span className="bg-[#3ea6ff] text-[#0f0f0f] text-xs rounded-full px-1.5 py-0.5 font-bold">
                  {activeFilterCount}
                </span>
              )}
              <span className="text-xs">{showFilters ? "▲" : "▼"}</span>
            </button>

            {showFilters && (
              <div className="mt-2 space-y-2">
                {/* Date Range */}
                <div className="flex flex-wrap gap-1">
                  {[
                    { value: "all", label: "All Time" },
                    { value: "today", label: "Today" },
                    { value: "week", label: "This Week" },
                    { value: "month", label: "This Month" },
                  ].map(({ value, label }) => (
                    <button
                      key={value}
                      onClick={() => setDateRange(value)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        dateRange === value
                          ? "bg-[#f1f1f1] text-[#0f0f0f]"
                          : "bg-[#272727] text-[#aaa] hover:bg-[#3f3f3f]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Duration */}
                <div className="flex flex-wrap gap-1">
                  {[
                    { value: "all", label: "Any Length" },
                    { value: "short", label: "< 4 min" },
                    { value: "medium", label: "4-20 min" },
                    { value: "long", label: "> 20 min" },
                  ].map(({ value, label }) => (
                    <button
                      key={value}
                      onClick={() => setDuration(value)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        duration === value
                          ? "bg-[#f1f1f1] text-[#0f0f0f]"
                          : "bg-[#272727] text-[#aaa] hover:bg-[#3f3f3f]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Completion */}
                <div className="flex flex-wrap gap-1">
                  {[
                    { value: "all", label: "Any Progress" },
                    { value: "finished", label: "Finished" },
                    { value: "started", label: "In Progress" },
                    { value: "abandoned", label: "Barely Watched" },
                  ].map(({ value, label }) => (
                    <button
                      key={value}
                      onClick={() => setCompletion(value)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        completion === value
                          ? "bg-[#f1f1f1] text-[#0f0f0f]"
                          : "bg-[#272727] text-[#aaa] hover:bg-[#3f3f3f]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Channel filter */}
                {channels.length > 0 && (
                  <select
                    value={channelFilter}
                    onChange={(e) => setChannelFilter(e.target.value)}
                    className="w-full bg-[#181818] border border-[#3f3f3f] rounded-lg px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="">All Channels</option>
                    {channels.map((ch) => (
                      <option key={ch} value={ch}>{ch}</option>
                    ))}
                  </select>
                )}

                {/* Sort */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#717171]">Sort by:</span>
                  {[
                    { value: "date", label: "Recent" },
                    { value: "duration", label: "Longest" },
                    { value: "completion", label: "Most Watched" },
                  ].map(({ value, label }) => (
                    <button
                      key={value}
                      onClick={() => setSortBy(value)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        sortBy === value
                          ? "bg-[#f1f1f1] text-[#0f0f0f]"
                          : "bg-[#272727] text-[#aaa] hover:bg-[#3f3f3f]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Clear filters */}
                {activeFilterCount > 0 && (
                  <button
                    onClick={() => {
                      setDateRange("all");
                      setDuration("all");
                      setCompletion("all");
                      setChannelFilter("");
                      setSortBy("date");
                    }}
                    className="text-xs text-[#ff4444] hover:text-[#ff6666]"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Watch Stats Banner */}
      {activeTab === "history" && stats && stats.totalVideos > 0 && (
        <div className="px-4 py-3 border-b border-[#272727] flex gap-4">
          <div className="text-center">
            <p className="text-lg font-bold text-[#f1f1f1]">{stats.totalVideos}</p>
            <p className="text-xs text-[#717171]">Videos</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-[#f1f1f1]">{formatDuration(stats.totalWatchTime)}</p>
            <p className="text-xs text-[#717171]">Watch Time</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-[#f1f1f1]">{stats.finishedCount}</p>
            <p className="text-xs text-[#717171]">Finished</p>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === "dashboard" ? (
          <WatchTimeDashboard />
        ) : activeTab === "notes" ? (
          <div className="p-4">
          {Object.keys(notesByVideo).length === 0 ? (
            <div className="text-center text-[#717171] py-12">
              <p className="text-3xl mb-3">📝</p>
              <p>No notes yet</p>
              <p className="text-xs mt-1">Press Alt+N while watching a video</p>
            </div>
          ) : (
            <div className="space-y-3">
              {Object.entries(notesByVideo).map(([videoId, { title, channel, notes: videoNotes }]) => (
                <div key={videoId} className="bg-[#181818] rounded-xl overflow-hidden">
                  <button
                    onClick={() => openVideo(videoId)}
                    className="w-full text-left p-3 hover:bg-[#272727] transition-colors"
                  >
                    <p className="text-sm font-medium text-[#f1f1f1] line-clamp-1">{title}</p>
                    <p className="text-xs text-[#aaa]">{channel}</p>
                  </button>
                  <div className="border-t border-[#272727]">
                    {videoNotes.map((note) => (
                      <div key={note.id} className="flex items-start gap-3 p-3 hover:bg-[#1a1a1a] group">
                        <button
                          onClick={() => openVideo(videoId, note.timestamp)}
                          className="text-[#3ea6ff] font-mono text-xs font-bold whitespace-nowrap mt-0.5 hover:underline"
                        >
                          {formatTime(note.timestamp)}
                        </button>
                        <p className="flex-1 text-sm text-[#d2d2d2]">{note.text}</p>
                        <button
                          onClick={() => deleteNote(note.id)}
                          className="text-[#717171] hover:text-[#ff4444] opacity-0 group-hover:opacity-100 transition-opacity text-sm"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          </div>
        ) : (
          <div className="p-4">
          {history.length === 0 ? (
            <div className="text-center text-[#717171] py-12">
              <p className="text-3xl mb-3">📺</p>
              <p>No videos found</p>
              <p className="text-xs mt-1">
                {activeFilterCount > 0 ? "Try adjusting your filters" : "Start watching YouTube videos to track them"}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {history.map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => openVideo(entry.videoId)}
                  className="w-full text-left flex gap-3 p-2 rounded-xl hover:bg-[#272727] transition-colors"
                >
                  <div className="relative">
                    <img
                      src={entry.thumbnailUrl}
                      alt=""
                      className="w-24 h-14 object-cover rounded-lg"
                    />
                    <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] px-1 rounded">
                      {formatTime(entry.duration)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[#f1f1f1] line-clamp-2">{entry.videoTitle}</p>
                    <p className="text-xs text-[#aaa] mt-1">{entry.channelName}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-1 bg-[#3f3f3f] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#ff0000] rounded-full"
                          style={{ width: `${entry.watchedPercent}%` }}
                        />
                      </div>
                      <span className="text-xs text-[#717171]">
                        {entry.watchedPercent}%
                      </span>
                    </div>
                  </div>
                  <span className="text-xs text-[#717171] whitespace-nowrap">
                    {formatDate(entry.watchedAt)}
                  </span>
                </button>
              ))}
            </div>
          )
          }
          </div>
        )}
      </div>
    </div>
  );
}
