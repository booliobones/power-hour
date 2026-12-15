"use client";

import { useEffect, useState, useCallback } from "react";
import type { AppState, GeneratedSong, ResolvedSong } from "@/lib/types";
import SpotifyLogin from "./components/SpotifyLogin";
import PromptInput from "./components/PromptInput";
import Playlist from "./components/Playlist";
import Player from "./components/Player";

export default function Home() {
  const [appState, setAppState] = useState<AppState>("disconnected");
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [songs, setSongs] = useState<ResolvedSong[]>([]);
  const [found, setFound] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error")) {
      setError(`Spotify auth failed: ${params.get("error")}`);
    }

    fetch("/api/spotify/token")
      .then((res) => res.json())
      .then((data) => {
        if (data.accessToken) {
          setAccessToken(data.accessToken);
          setAppState("connected");
        }
      });
  }, []);

  const handleGenerate = async (prompt: string) => {
    setAppState("generating");
    setError(null);

    try {
      const genRes = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      if (!genRes.ok) {
        const err = await genRes.json();
        throw new Error(err.error || "Generation failed");
      }

      const { songs: generated } = (await genRes.json()) as {
        songs: GeneratedSong[];
      };

      setAppState("resolving");

      const searchRes = await fetch("/api/spotify/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ songs: generated }),
      });

      if (!searchRes.ok) {
        const err = await searchRes.json();
        throw new Error(err.error || "Spotify search failed");
      }

      const resolved = await searchRes.json();
      setSongs(resolved.songs);
      setFound(resolved.found);
      setAppState("ready");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setAppState("connected");
    }
  };

  const handleStart = () => {
    setAppState("playing");
  };

  const handleEnd = useCallback(() => {
    setAppState("ready");
  }, []);

  const handleNewPlaylist = () => {
    setSongs([]);
    setFound(0);
    setAppState("connected");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-12">
      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-3 font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {appState === "disconnected" && <SpotifyLogin />}

      {appState === "connected" && (
        <PromptInput onGenerate={handleGenerate} isLoading={false} />
      )}

      {(appState === "generating" || appState === "resolving") && (
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
          <p className="text-zinc-500">
            {appState === "generating"
              ? "Generating your playlist with AI..."
              : "Finding songs on Spotify..."}
          </p>
        </div>
      )}

      {appState === "ready" && (
        <div className="flex w-full flex-col items-center gap-4">
          <Playlist songs={songs} onStart={handleStart} found={found} />
          <button
            onClick={handleNewPlaylist}
            className="text-sm text-zinc-400 underline transition-colors hover:text-zinc-600"
          >
            Generate a different playlist
          </button>
        </div>
      )}

      {appState === "playing" && accessToken && (
        <Player songs={songs} accessToken={accessToken} onEnd={handleEnd} />
      )}
    </div>
  );
}
