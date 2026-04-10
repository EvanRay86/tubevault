import { getVideoId, getVideoInfo, getPlayer, formatTimestamp, isVideoPage } from "@/utils/youtube";
import { isPlaylistPage, setupPlaylistTools, cleanupPlaylistTools } from "./playlist-tools";
import type { VideoNote, MessageAction } from "@/types";

let currentVideoId: string | null = null;
let progressInterval: ReturnType<typeof setInterval> | null = null;
let notesForCurrentVideo: VideoNote[] = [];

/** Initialize TubeVault on page load and navigation */
function init(): void {
  // YouTube uses SPA navigation — listen for their custom event
  document.addEventListener("yt-navigate-finish", onNavigate);
  // Also check on initial load
  setTimeout(onNavigate, 1000);

  // Listen for keyboard shortcut trigger from service worker
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "TRIGGER_ADD_NOTE") {
      openNoteInput();
    }
  });
}

/** Called when YouTube navigates to a new page */
function onNavigate(): void {
  const videoId = getVideoId(window.location.href);

  if (videoId && videoId !== currentVideoId) {
    currentVideoId = videoId;
    cleanupPlaylistTools();
    setupVideoPage();
  } else if (!videoId) {
    currentVideoId = null;
    cleanup();
  }

  // Playlist page detection
  if (isPlaylistPage()) {
    setupPlaylistTools();
  } else {
    cleanupPlaylistTools();
  }
}

/** Set up TubeVault UI for a video page */
async function setupVideoPage(): Promise<void> {
  // Wait for player to be ready
  await waitForElement("video.html5-main-video");
  await waitForElement("#above-the-fold");

  // Track this video in watch history
  const info = getVideoInfo();
  if (info) {
    sendMessage({ type: "TRACK_VIDEO", payload: info });
  }

  // Start tracking watch progress
  startProgressTracking();

  // Load notes for this video
  await loadNotes();

  // Inject note button into player controls
  injectNoteButton();

  // Render note markers on progress bar
  renderMarkers();
}

/** Inject the "Note" button into YouTube's player controls */
function injectNoteButton(): void {
  // Remove any existing button
  document.getElementById("tubevault-note-btn")?.remove();

  const controls = document.querySelector(".ytp-right-controls");
  if (!controls) return;

  const btn = document.createElement("button");
  btn.id = "tubevault-note-btn";
  btn.className = "ytp-button tubevault-btn";
  btn.title = "Add note (Alt+N)";
  btn.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="white">
    <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
  </svg>`;
  btn.addEventListener("click", openNoteInput);
  controls.prepend(btn);
}

/** Open the note input panel */
function openNoteInput(): void {
  // Remove existing panel if open
  document.getElementById("tubevault-note-panel")?.remove();

  const player = getPlayer();
  if (!player) return;

  const currentTime = player.currentTime;
  const timestamp = formatTimestamp(currentTime);

  // Pause the video
  player.pause();

  const panel = document.createElement("div");
  panel.id = "tubevault-note-panel";
  panel.innerHTML = `
    <div class="tubevault-note-header">
      <span class="tubevault-note-timestamp">${timestamp}</span>
      <button class="tubevault-note-close">&times;</button>
    </div>
    <textarea class="tubevault-note-input" placeholder="Type your note..." autofocus></textarea>
    <div class="tubevault-note-actions">
      <button class="tubevault-note-save">Save</button>
    </div>
  `;

  // Position over the video player
  const playerContainer = document.querySelector("#movie_player");
  if (playerContainer) {
    playerContainer.appendChild(panel);
  }

  // Stop ALL keyboard events from reaching YouTube's player
  panel.addEventListener("keydown", (e) => e.stopPropagation());
  panel.addEventListener("keyup", (e) => e.stopPropagation());
  panel.addEventListener("keypress", (e) => e.stopPropagation());

  // Wire up events
  const textarea = panel.querySelector(".tubevault-note-input") as HTMLTextAreaElement;
  const saveBtn = panel.querySelector(".tubevault-note-save") as HTMLButtonElement;
  const closeBtn = panel.querySelector(".tubevault-note-close") as HTMLButtonElement;

  saveBtn.addEventListener("click", async () => {
    const text = textarea.value.trim();
    if (!text || !currentVideoId) return;

    const info = getVideoInfo();
    await sendMessage({
      type: "ADD_NOTE",
      payload: {
        videoId: currentVideoId,
        videoTitle: info?.title || "",
        channelName: info?.channelName || "",
        channelId: info?.channelId || "",
        timestamp: currentTime,
        text,
      },
    });

    panel.remove();
    player.play();
    await loadNotes();
    renderMarkers();
  });

  closeBtn.addEventListener("click", () => {
    panel.remove();
    player.play();
  });

  // Save on Enter (Shift+Enter for newline)
  textarea.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      saveBtn.click();
    }
    if (e.key === "Escape") {
      closeBtn.click();
    }
  });

  textarea.focus();
}

/** Render colored markers on the video progress bar for saved notes */
function renderMarkers(): void {
  // Remove existing markers
  document.querySelectorAll(".tubevault-marker").forEach((el) => el.remove());

  const progressBar = document.querySelector(".ytp-progress-bar");
  const player = getPlayer();
  if (!progressBar || !player || !player.duration) return;

  for (const note of notesForCurrentVideo) {
    const percent = (note.timestamp / player.duration) * 100;
    const marker = document.createElement("div");
    marker.className = "tubevault-marker";
    marker.style.left = `${percent}%`;
    marker.title = `${formatTimestamp(note.timestamp)}: ${note.text.substring(0, 50)}`;
    marker.addEventListener("click", (e) => {
      e.stopPropagation();
      player.currentTime = note.timestamp;
    });
    progressBar.appendChild(marker);
  }
}

/** Load notes for the current video */
async function loadNotes(): Promise<void> {
  if (!currentVideoId) return;
  const result = await sendMessage({
    type: "GET_NOTES",
    payload: { videoId: currentVideoId },
  });
  notesForCurrentVideo = (result as VideoNote[]) || [];
}

/** Track how much of the video the user watches */
function startProgressTracking(): void {
  if (progressInterval) clearInterval(progressInterval);
  progressInterval = setInterval(() => {
    const player = getPlayer();
    if (player && currentVideoId && !player.paused) {
      sendMessage({
        type: "UPDATE_WATCH_PROGRESS",
        payload: { videoId: currentVideoId, currentTime: player.currentTime },
      });
    }
  }, 10_000); // Update every 10 seconds
}

/** Clean up when leaving a video page */
function cleanup(): void {
  if (progressInterval) {
    clearInterval(progressInterval);
    progressInterval = null;
  }
  document.getElementById("tubevault-note-btn")?.remove();
  document.getElementById("tubevault-note-panel")?.remove();
  document.querySelectorAll(".tubevault-marker").forEach((el) => el.remove());
  notesForCurrentVideo = [];
}

/** Send a message to the service worker */
function sendMessage(message: MessageAction): Promise<unknown> {
  return chrome.runtime.sendMessage(message);
}

/** Wait for a DOM element to appear */
function waitForElement(selector: string, timeout = 10_000): Promise<Element> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(selector);
    if (existing) return resolve(existing);

    const observer = new MutationObserver(() => {
      const el = document.querySelector(selector);
      if (el) {
        observer.disconnect();
        resolve(el);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Timeout waiting for ${selector}`));
    }, timeout);
  });
}

// Start
init();
