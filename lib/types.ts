export interface GeneratedSong {
  title: string;
  artist: string;
  startTimestamp: number;
}

export interface ResolvedSong extends GeneratedSong {
  spotifyUri: string | null;
  spotifyId: string | null;
  albumArt: string | null;
  durationMs: number | null;
}

export type AppState =
  | "disconnected"
  | "connected"
  | "generating"
  | "resolving"
  | "ready"
  | "playing";
