const SPOTIFY_API = "https://api.spotify.com/v1";

export async function searchTrack(
  title: string,
  artist: string,
  accessToken: string
): Promise<{
  uri: string;
  id: string;
  albumArt: string | null;
  durationMs: number;
  spotifyTitle: string;
  spotifyArtist: string;
} | null> {
  // Try exact search first, then looser fallback
  const queries = [
    `track:${title} artist:${artist}`,
    `${title} ${artist}`,
  ];

  for (const q of queries) {
    const query = encodeURIComponent(q);
    const res = await fetch(`${SPOTIFY_API}/search?q=${query}&type=track&limit=1`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) continue;

    const data = await res.json();
    const track = data.tracks?.items?.[0];
    if (track) {
      return {
        uri: track.uri,
        id: track.id,
        albumArt: track.album?.images?.[0]?.url ?? null,
        durationMs: track.duration_ms,
        spotifyTitle: track.name,
        spotifyArtist: track.artists?.map((a: { name: string }) => a.name).join(", "),
      };
    }
  }

  return null;
}

export async function playTrack(
  accessToken: string,
  deviceId: string,
  trackUri: string,
  positionMs: number
): Promise<boolean> {
  const res = await fetch(`${SPOTIFY_API}/me/player/play?device_id=${deviceId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      uris: [trackUri],
      position_ms: positionMs,
    }),
  });

  return res.ok;
}

export async function transferPlayback(
  accessToken: string,
  deviceId: string
): Promise<boolean> {
  const res = await fetch(`${SPOTIFY_API}/me/player`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      device_ids: [deviceId],
      play: false,
    }),
  });

  return res.ok;
}
