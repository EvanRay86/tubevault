import { db } from "./db";
import type { VideoNote } from "@/types";

export async function addNote(
  note: Omit<VideoNote, "id" | "createdAt" | "updatedAt">
): Promise<VideoNote> {
  const fullNote: VideoNote = {
    ...note,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await db.notes.add(fullNote);
  return fullNote;
}

export async function getNotesForVideo(videoId: string): Promise<VideoNote[]> {
  return db.notes.where("videoId").equals(videoId).sortBy("timestamp");
}

export async function getAllNotes(): Promise<VideoNote[]> {
  return db.notes.orderBy("createdAt").reverse().toArray();
}

export async function updateNote(id: string, text: string): Promise<void> {
  await db.notes.update(id, { text, updatedAt: Date.now() });
}

export async function deleteNote(id: string): Promise<void> {
  await db.notes.delete(id);
}

export async function searchNotes(query: string): Promise<VideoNote[]> {
  const lower = query.toLowerCase();
  return db.notes
    .filter(
      (note) =>
        note.text.toLowerCase().includes(lower) ||
        note.videoTitle.toLowerCase().includes(lower) ||
        note.channelName.toLowerCase().includes(lower)
    )
    .toArray();
}

export async function getNoteCount(): Promise<number> {
  return db.notes.count();
}
