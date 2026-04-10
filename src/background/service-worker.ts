import { addNote, getNotesForVideo, getAllNotes, updateNote, deleteNote, searchNotes } from "@/storage/notes";
import { trackVideo, updateWatchProgress, getHistory, getChannels, getWatchStats } from "@/storage/history";
import type { MessageAction } from "@/types";

// Handle messages from content script and popup/sidepanel
chrome.runtime.onMessage.addListener((message: MessageAction, _sender, sendResponse) => {
  handleMessage(message).then(sendResponse);
  return true; // Keep channel open for async response
});

async function handleMessage(message: MessageAction): Promise<unknown> {
  switch (message.type) {
    case "ADD_NOTE":
      return addNote(message.payload);
    case "GET_NOTES":
      return getNotesForVideo(message.payload.videoId);
    case "GET_ALL_NOTES":
      return getAllNotes();
    case "DELETE_NOTE":
      return deleteNote(message.payload.id);
    case "UPDATE_NOTE":
      return updateNote(message.payload.id, message.payload.text);
    case "SEARCH_NOTES":
      return searchNotes(message.payload.query);
    case "TRACK_VIDEO":
      return trackVideo(message.payload);
    case "UPDATE_WATCH_PROGRESS":
      return updateWatchProgress(message.payload.videoId, message.payload.currentTime);
    case "GET_HISTORY":
      return getHistory(message.payload as any);
    case "GET_CHANNELS":
      return getChannels();
    case "GET_WATCH_STATS":
      return getWatchStats(message.payload?.dateRange as any);
    case "OPEN_SIDE_PANEL":
      // Open the side panel in the current window
      const window = await chrome.windows.getCurrent();
      if (window?.id) {
        await chrome.sidePanel.open({ windowId: window.id });
      }
      return { ok: true };
    default:
      return { error: "Unknown message type" };
  }
}

// Handle keyboard shortcut command
chrome.commands.onCommand.addListener(async (command) => {
  if (command === "add-note") {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id && tab.url?.includes("youtube.com/watch")) {
      chrome.tabs.sendMessage(tab.id, { type: "TRIGGER_ADD_NOTE" });
    }
  }
});

// Clicking the extension icon opens the side panel directly
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});
