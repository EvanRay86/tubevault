import { useState, useEffect } from "react";
import type { VideoNote } from "@/types";

export function Popup() {
  const [recentNotes, setRecentNotes] = useState<VideoNote[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    chrome.runtime.sendMessage({ type: "GET_ALL_NOTES" }, (notes: VideoNote[]) => {
      if (notes) setRecentNotes(notes.slice(0, 10));
    });
  }, []);

  const handleSearch = () => {
    if (!searchQuery.trim()) return;
    chrome.runtime.sendMessage(
      { type: "SEARCH_NOTES", payload: { query: searchQuery } },
      (results: VideoNote[]) => {
        if (results) setRecentNotes(results);
      }
    );
  };

  const openSidePanel = () => {
    chrome.runtime.sendMessage({ type: "OPEN_SIDE_PANEL" });
    // Don't close popup immediately — let service worker open side panel first
    setTimeout(() => window.close(), 300);
  };

  const openVideo = (videoId: string, timestamp: number) => {
    chrome.tabs.create({
      url: `https://www.youtube.com/watch?v=${videoId}&t=${Math.floor(timestamp)}s`,
    });
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="w-80 p-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-bold text-[#f1f1f1]">
          TubeVault
        </h1>
        <button
          onClick={openSidePanel}
          className="text-xs text-[#aaa] hover:text-white transition-colors"
        >
          Open Full View &rarr;
        </button>
      </div>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          placeholder="Search notes..."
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
      </div>

      {recentNotes.length === 0 ? (
        <div className="text-center text-[#717171] py-8">
          <p className="text-2xl mb-2">📝</p>
          <p className="text-sm">No notes yet.</p>
          <p className="text-xs mt-1">
            Watch a YouTube video and press Alt+N to add your first note!
          </p>
        </div>
      ) : (
        <div className="space-y-1 max-h-80 overflow-y-auto">
          {recentNotes.map((note) => (
            <button
              key={note.id}
              onClick={() => openVideo(note.videoId, note.timestamp)}
              className="w-full text-left bg-[#181818] hover:bg-[#272727] rounded-lg p-3 transition-colors"
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[#ff0000] font-mono text-xs font-bold">
                  {formatTime(note.timestamp)}
                </span>
                <span className="text-[#aaa] text-xs truncate">
                  {note.videoTitle}
                </span>
              </div>
              <p className="text-sm text-[#f1f1f1] line-clamp-2">{note.text}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
