"use client";

import type { ResolvedSong } from "@/lib/types";

interface PlaylistProps {
  songs: ResolvedSong[];
  onStart: () => void;
  found: number;
}

export default function Playlist({ songs, onStart, found }: PlaylistProps) {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
            Your Power Hour
          </h2>
          <p className="text-sm text-zinc-500">
            {found} of {songs.length} songs found on Spotify
          </p>
        </div>
        <button
          onClick={onStart}
          disabled={found === 0}
          className="h-12 rounded-full bg-[#1DB954] px-8 text-base font-semibold text-white transition-colors hover:bg-[#1ed760] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Start Power Hour
        </button>
      </div>
      <div className="flex flex-col divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-white">
        {songs.map((song, i) => (
          <div
            key={i}
            className={`flex items-center gap-4 px-4 py-3 ${
              !song.spotifyUri ? "opacity-40" : ""
            }`}
          >
            <span className="w-8 text-right text-sm font-medium text-zinc-400">
              {i + 1}
            </span>
            {song.albumArt ? (
              <img
                src={song.albumArt}
                alt=""
                className="h-10 w-10 rounded"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded bg-zinc-100">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-zinc-400"
                >
                  <path d="M9 18V5l12-2v13" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                </svg>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-medium text-zinc-900">
                {song.title}
              </p>
              <p className="truncate text-sm text-zinc-500">{song.artist}</p>
            </div>
            {song.spotifyUri ? (
              <span className="text-xs text-zinc-400">
                @{Math.floor(song.startTimestamp / 60)}:
                {String(song.startTimestamp % 60).padStart(2, "0")}
              </span>
            ) : (
              <span className="text-xs text-red-400">Not found</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
