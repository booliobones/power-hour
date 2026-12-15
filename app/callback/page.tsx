"use client";

import { useEffect } from "react";

export default function CallbackPage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("access_token");
    const refresh = params.get("refresh_token");

    if (token) {
      sessionStorage.setItem("spotify_access_token", token);
      if (refresh) sessionStorage.setItem("spotify_refresh_token", refresh);
    }

    window.location.href = "/";
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
        <p className="text-zinc-500">Connecting to Spotify...</p>
      </div>
    </div>
  );
}
