import { searchTrack } from "@/lib/spotify";
import type { GeneratedSong, ResolvedSong } from "@/lib/types";

export async function POST(request: Request) {
  const authHeader = request.headers.get("Authorization");
  const accessToken = authHeader?.replace("Bearer ", "");

  if (!accessToken) {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { songs } = (await request.json()) as { songs: GeneratedSong[] };

  if (!Array.isArray(songs)) {
    return Response.json({ error: "Songs array required" }, { status: 400 });
  }

  const resolved: ResolvedSong[] = await Promise.all(
    songs.map(async (song) => {
      const result = await searchTrack(song.title, song.artist, accessToken);
      return {
        ...song,
        title: result?.spotifyTitle ?? song.title,
        artist: result?.spotifyArtist ?? song.artist,
        spotifyUri: result?.uri ?? null,
        spotifyId: result?.id ?? null,
        albumArt: result?.albumArt ?? null,
        durationMs: result?.durationMs ?? null,
      };
    })
  );

  // Keep only songs found on Spotify, cap at 60
  const foundSongs = resolved.filter((s) => s.spotifyUri).slice(0, 60);
  const notFound = resolved.filter((s) => !s.spotifyUri);

  return Response.json({
    songs: foundSongs,
    found: foundSongs.length,
    notFound: notFound.length,
    total: 60,
  });
}
