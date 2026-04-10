import { useState, useEffect } from "react";
import type { WatchHistoryEntry } from "@/types";

interface ChannelTime {
  name: string;
  totalSeconds: number;
  videoCount: number;
}

interface DayData {
  label: string;
  totalSeconds: number;
  videoCount: number;
}

type TimeRange = "week" | "month" | "all";

export function WatchTimeDashboard() {
  const [range, setRange] = useState<TimeRange>("week");
  const [history, setHistory] = useState<WatchHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    chrome.runtime.sendMessage(
      { type: "GET_HISTORY", payload: { dateRange: range, limit: 5000 } },
      (result: WatchHistoryEntry[]) => {
        if (result) setHistory(result);
        setLoading(false);
      }
    );
  }, [range]);

  // Compute stats
  const totalWatchTime = history.reduce((sum, e) => sum + e.watchedDuration, 0);
  const totalVideos = history.length;
  const finishedCount = history.filter((e) => e.watchedPercent >= 90).length;
  const avgPerVideo = totalVideos > 0 ? totalWatchTime / totalVideos : 0;

  // Daily breakdown
  const dailyData = getDailyBreakdown(history, range);
  const maxDaySeconds = Math.max(...dailyData.map((d) => d.totalSeconds), 1);

  // Top channels by watch time
  const channelData = getChannelBreakdown(history).slice(0, 8);
  const maxChannelSeconds = channelData.length > 0 ? channelData[0].totalSeconds : 1;

  // Average daily
  const daysInRange = range === "week" ? 7 : range === "month" ? 30 : Math.max(dailyData.length, 1);
  const avgDaily = totalWatchTime / daysInRange;

  return (
    <div className="p-4 space-y-5">
      {/* Range Selector */}
      <div className="flex gap-1">
        {([
          { value: "week" as TimeRange, label: "This Week" },
          { value: "month" as TimeRange, label: "This Month" },
          { value: "all" as TimeRange, label: "All Time" },
        ]).map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setRange(value)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              range === value
                ? "bg-[#f1f1f1] text-[#0f0f0f]"
                : "bg-[#272727] text-[#aaa] hover:bg-[#3f3f3f]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center text-[#717171] py-12">Loading...</div>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Total Watch Time" value={formatDuration(totalWatchTime)} />
            <StatCard label="Videos Watched" value={String(totalVideos)} />
            <StatCard label="Avg Per Day" value={formatDuration(avgDaily)} />
            <StatCard label="Finished" value={`${finishedCount}/${totalVideos}`} />
          </div>

          {/* Daily Bar Chart */}
          <div className="bg-[#181818] rounded-xl p-4">
            <h3 className="text-sm font-medium text-[#f1f1f1] mb-3">Daily Watch Time</h3>
            <div className="flex items-end gap-1 h-28">
              {dailyData.map((day, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full bg-[#ff0000] rounded-t-sm transition-all duration-300 min-h-[2px]"
                    style={{ height: `${(day.totalSeconds / maxDaySeconds) * 100}%` }}
                    title={`${day.label}: ${formatDuration(day.totalSeconds)} (${day.videoCount} videos)`}
                  />
                  <span className="text-[9px] text-[#717171]">{day.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Channels */}
          {channelData.length > 0 && (
            <div className="bg-[#181818] rounded-xl p-4">
              <h3 className="text-sm font-medium text-[#f1f1f1] mb-3">Top Channels</h3>
              <div className="space-y-2">
                {channelData.map((ch, i) => (
                  <div key={ch.name} className="flex items-center gap-3">
                    <span className="text-xs text-[#717171] w-4 text-right">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm text-[#f1f1f1] truncate">{ch.name}</span>
                        <span className="text-xs text-[#aaa] whitespace-nowrap ml-2">
                          {formatDuration(ch.totalSeconds)} · {ch.videoCount} vids
                        </span>
                      </div>
                      <div className="h-1.5 bg-[#272727] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#ff0000] rounded-full transition-all duration-300"
                          style={{ width: `${(ch.totalSeconds / maxChannelSeconds) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Avg Video Length Distribution */}
          <div className="bg-[#181818] rounded-xl p-4">
            <h3 className="text-sm font-medium text-[#f1f1f1] mb-3">Video Lengths</h3>
            <div className="flex gap-2">
              {(() => {
                const short = history.filter((e) => e.duration < 240).length;
                const medium = history.filter((e) => e.duration >= 240 && e.duration <= 1200).length;
                const long = history.filter((e) => e.duration > 1200).length;
                const total = Math.max(short + medium + long, 1);
                return (
                  <>
                    <LengthBucket label="Short" sublabel="< 4 min" count={short} percent={(short / total) * 100} />
                    <LengthBucket label="Medium" sublabel="4-20 min" count={medium} percent={(medium / total) * 100} />
                    <LengthBucket label="Long" sublabel="> 20 min" count={long} percent={(long / total) * 100} />
                  </>
                );
              })()}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#181818] rounded-xl p-3 text-center">
      <p className="text-lg font-bold text-[#f1f1f1]">{value}</p>
      <p className="text-xs text-[#717171]">{label}</p>
    </div>
  );
}

function LengthBucket({ label, sublabel, count, percent }: {
  label: string; sublabel: string; count: number; percent: number;
}) {
  return (
    <div className="flex-1 bg-[#272727] rounded-lg p-3 text-center">
      <p className="text-lg font-bold text-[#f1f1f1]">{count}</p>
      <p className="text-xs text-[#aaa]">{label}</p>
      <p className="text-[10px] text-[#717171]">{sublabel}</p>
      <div className="h-1 bg-[#3f3f3f] rounded-full mt-2 overflow-hidden">
        <div className="h-full bg-[#ff0000] rounded-full" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function getDailyBreakdown(history: WatchHistoryEntry[], range: TimeRange): DayData[] {
  const days = range === "week" ? 7 : range === "month" ? 30 : 14;
  const result: DayData[] = [];
  const now = Date.now();

  for (let i = days - 1; i >= 0; i--) {
    const dayStart = new Date(now - i * 86400000);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart.getTime() + 86400000);

    const dayVideos = history.filter(
      (e) => e.watchedAt >= dayStart.getTime() && e.watchedAt < dayEnd.getTime()
    );

    result.push({
      label: dayStart.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2),
      totalSeconds: dayVideos.reduce((sum, e) => sum + e.watchedDuration, 0),
      videoCount: dayVideos.length,
    });
  }

  return result;
}

function getChannelBreakdown(history: WatchHistoryEntry[]): ChannelTime[] {
  const map = new Map<string, ChannelTime>();

  for (const entry of history) {
    const existing = map.get(entry.channelName);
    if (existing) {
      existing.totalSeconds += entry.watchedDuration;
      existing.videoCount += 1;
    } else {
      map.set(entry.channelName, {
        name: entry.channelName,
        totalSeconds: entry.watchedDuration,
        videoCount: 1,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.totalSeconds - a.totalSeconds);
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}
