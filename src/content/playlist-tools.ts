/**
 * Playlist Power Tools — injected into YouTube playlist pages.
 * Adds sort, filter, and visual enhancements to playlists.
 */

interface PlaylistVideo {
  element: HTMLElement;
  title: string;
  channel: string;
  duration: number;        // seconds
  index: number;
  videoId: string;
}

let playlistToolsInjected = false;

/** Check if we're on a playlist page */
export function isPlaylistPage(): boolean {
  return window.location.pathname === "/playlist" ||
    window.location.search.includes("list=");
}

/** Set up playlist tools when on a playlist page */
export async function setupPlaylistTools(): Promise<void> {
  if (!isPlaylistPage() || playlistToolsInjected) return;

  // Wait for playlist items to load
  await waitForPlaylistItems();
  playlistToolsInjected = true;

  injectPlaylistToolbar();
}

/** Clean up playlist tools */
export function cleanupPlaylistTools(): void {
  document.getElementById("tubevault-playlist-toolbar")?.remove();
  playlistToolsInjected = false;
}

/** Parse all videos in the current playlist */
function getPlaylistVideos(): PlaylistVideo[] {
  const items = document.querySelectorAll("ytd-playlist-video-renderer");
  const videos: PlaylistVideo[] = [];

  items.forEach((item, index) => {
    const el = item as HTMLElement;
    const titleEl = el.querySelector("#video-title") as HTMLElement;
    const channelEl = el.querySelector("#channel-name a, #channel-name yt-formatted-string") as HTMLElement;
    const durationEl = el.querySelector("span.ytd-thumbnail-overlay-time-status-renderer") as HTMLElement;
    const linkEl = el.querySelector("a#video-title") as HTMLAnchorElement;

    const title = titleEl?.textContent?.trim() || "";
    const channel = channelEl?.textContent?.trim() || "";
    const durationText = durationEl?.textContent?.trim() || "0:00";
    const duration = parseDuration(durationText);
    const videoId = linkEl?.href ? new URL(linkEl.href).searchParams.get("v") || "" : "";

    videos.push({ element: el, title, channel, duration, index, videoId });
  });

  return videos;
}

/** Parse "1:23:45" or "12:34" or "1:23" into seconds */
function parseDuration(text: string): number {
  const parts = text.split(":").map((p) => parseInt(p.trim(), 10));
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

/** Format seconds to readable string */
function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

/** Inject the toolbar above the playlist */
function injectPlaylistToolbar(): void {
  document.getElementById("tubevault-playlist-toolbar")?.remove();

  const playlistHeader = document.querySelector("ytd-playlist-header-renderer, #header-container");
  if (!playlistHeader) return;

  const videos = getPlaylistVideos();
  const totalDuration = videos.reduce((sum, v) => sum + v.duration, 0);

  const toolbar = document.createElement("div");
  toolbar.id = "tubevault-playlist-toolbar";
  toolbar.innerHTML = `
    <div class="tubevault-pl-stats">
      <span>${videos.length} videos</span>
      <span>·</span>
      <span>Total: ${formatDuration(totalDuration)}</span>
    </div>
    <div class="tubevault-pl-controls">
      <div class="tubevault-pl-group">
        <label>Sort:</label>
        <select id="tubevault-pl-sort">
          <option value="default">Default</option>
          <option value="duration-asc">Shortest First</option>
          <option value="duration-desc">Longest First</option>
          <option value="title-asc">Title A→Z</option>
          <option value="title-desc">Title Z→A</option>
        </select>
      </div>
      <div class="tubevault-pl-group">
        <label>Duration:</label>
        <select id="tubevault-pl-duration">
          <option value="all">All</option>
          <option value="short">&lt; 4 min</option>
          <option value="medium">4–20 min</option>
          <option value="long">&gt; 20 min</option>
        </select>
      </div>
      <div class="tubevault-pl-group">
        <label>Status:</label>
        <select id="tubevault-pl-status">
          <option value="all">All</option>
          <option value="watched">Watched</option>
          <option value="unwatched">Unwatched</option>
        </select>
      </div>
      <button id="tubevault-pl-reset" class="tubevault-pl-reset">Reset</button>
    </div>
  `;

  // Insert after the playlist header
  playlistHeader.parentElement?.insertBefore(toolbar, playlistHeader.nextSibling);

  // Wire up controls
  const sortSelect = toolbar.querySelector("#tubevault-pl-sort") as HTMLSelectElement;
  const durationSelect = toolbar.querySelector("#tubevault-pl-duration") as HTMLSelectElement;
  const statusSelect = toolbar.querySelector("#tubevault-pl-status") as HTMLSelectElement;
  const resetBtn = toolbar.querySelector("#tubevault-pl-reset") as HTMLButtonElement;

  const applyFilters = () => {
    const allVideos = getPlaylistVideos();
    let filtered = [...allVideos];

    // Duration filter
    const dur = durationSelect.value;
    if (dur === "short") filtered = filtered.filter((v) => v.duration < 240);
    else if (dur === "medium") filtered = filtered.filter((v) => v.duration >= 240 && v.duration <= 1200);
    else if (dur === "long") filtered = filtered.filter((v) => v.duration > 1200);

    // Watched status filter
    const status = statusSelect.value;
    if (status === "watched") {
      filtered = filtered.filter((v) => {
        const progressBar = v.element.querySelector("#progress");
        return progressBar && (progressBar as HTMLElement).style.width !== "0%";
      });
    } else if (status === "unwatched") {
      filtered = filtered.filter((v) => {
        const progressBar = v.element.querySelector("#progress");
        return !progressBar || (progressBar as HTMLElement).style.width === "0%" || !(progressBar as HTMLElement).style.width;
      });
    }

    // Sort
    const sort = sortSelect.value;
    switch (sort) {
      case "duration-asc":
        filtered.sort((a, b) => a.duration - b.duration);
        break;
      case "duration-desc":
        filtered.sort((a, b) => b.duration - a.duration);
        break;
      case "title-asc":
        filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case "title-desc":
        filtered.sort((a, b) => b.title.localeCompare(a.title));
        break;
    }

    // Apply: hide filtered-out videos, reorder visible ones
    const container = allVideos[0]?.element.parentElement;
    if (!container) return;

    const filteredIds = new Set(filtered.map((v) => v.videoId));

    // Hide/show
    allVideos.forEach((v) => {
      v.element.style.display = filteredIds.has(v.videoId) ? "" : "none";
    });

    // Reorder (only if sorting changed)
    if (sort !== "default") {
      filtered.forEach((v) => container.appendChild(v.element));
    }

    // Update stats
    const statsEl = toolbar.querySelector(".tubevault-pl-stats");
    const filteredDuration = filtered.reduce((sum, v) => sum + v.duration, 0);
    if (statsEl) {
      statsEl.innerHTML = `
        <span>${filtered.length}/${allVideos.length} videos</span>
        <span>·</span>
        <span>Total: ${formatDuration(filteredDuration)}</span>
      `;
    }
  };

  sortSelect.addEventListener("change", applyFilters);
  durationSelect.addEventListener("change", applyFilters);
  statusSelect.addEventListener("change", applyFilters);

  resetBtn.addEventListener("click", () => {
    sortSelect.value = "default";
    durationSelect.value = "all";
    statusSelect.value = "all";
    // Show all and restore original order
    const allVideos = getPlaylistVideos();
    allVideos.forEach((v) => (v.element.style.display = ""));
    allVideos.sort((a, b) => a.index - b.index);
    const container = allVideos[0]?.element.parentElement;
    if (container) allVideos.forEach((v) => container.appendChild(v.element));
    applyFilters();
  });
}

/** Wait for playlist items to appear in DOM */
function waitForPlaylistItems(): Promise<void> {
  return new Promise((resolve) => {
    const check = () => {
      if (document.querySelectorAll("ytd-playlist-video-renderer").length > 0) {
        resolve();
        return;
      }
      setTimeout(check, 500);
    };
    check();
    // Timeout after 10s
    setTimeout(resolve, 10_000);
  });
}
