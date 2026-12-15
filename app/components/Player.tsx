"use client";

import { useEffect, useRef, useState } from "react";
import type { ResolvedSong } from "@/lib/types";
import { playTrack } from "@/lib/spotify";

interface PlayerProps {
  songs: ResolvedSong[];
  accessToken: string;
  onEnd: () => void;
}

interface SpotifyDevice {
  id: string;
  name: string;
  type: string;
  is_active: boolean;
}

function playDrinkSound(audioCtx: AudioContext) {
  const playBlast = (startTime: number, duration: number) => {
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc1.type = "square";
    osc1.frequency.value = 440;
    osc2.type = "square";
    osc2.frequency.value = 554;

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);

    gain.gain.setValueAtTime(0.3, startTime);
    gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

    osc1.start(startTime);
    osc1.stop(startTime + duration);
    osc2.start(startTime);
    osc2.stop(startTime + duration);
  };

  playBlast(audioCtx.currentTime, 0.15);
  playBlast(audioCtx.currentTime + 0.2, 0.15);
  playBlast(audioCtx.currentTime + 0.4, 0.3);
}

async function setVolume(accessToken: string, percent: number) {
  await fetch(
    `https://api.spotify.com/v1/me/player/volume?volume_percent=${Math.round(percent)}`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
}

export default function Player({ songs, accessToken, onEnd }: PlayerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isPlaying, setIsPlaying] = useState(false);
  const [devices, setDevices] = useState<SpotifyDevice[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fadeRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const advanceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const currentIndexRef = useRef(0);
  const deviceIdRef = useRef<string | null>(null);
  const timeLeftRef = useRef(60);

  const playableSongs = useRef(songs.filter((s) => s.spotifyUri)).current;
  const currentSong = playableSongs[currentIndex];

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const clearFade = () => {
    if (fadeRef.current) {
      clearInterval(fadeRef.current);
      fadeRef.current = null;
    }
  };

  const clearAdvanceTimeout = () => {
    if (advanceTimeoutRef.current) {
      clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
  };

  const startFadeOut = () => {
    clearFade();
    let vol = 100;
    fadeRef.current = setInterval(() => {
      vol -= 6;
      if (vol <= 30) {
        clearFade();
        setVolume(accessToken, 30);
      } else {
        setVolume(accessToken, vol);
      }
    }, 300);
  };

  const startTimerForSong = () => {
    clearTimer();
    clearFade();
    clearAdvanceTimeout();
    timeLeftRef.current = 60;
    setTimeLeft(60);
    timerRef.current = setInterval(() => {
      timeLeftRef.current -= 1;
      setTimeLeft(timeLeftRef.current);
      if (timeLeftRef.current === 4) {
        startFadeOut();
      }
      if (timeLeftRef.current <= 0) {
        clearTimer();
        clearFade();
        if (audioCtxRef.current) {
          playDrinkSound(audioCtxRef.current);
        }
        advanceTimeoutRef.current = setTimeout(() => advanceToNext(), 800);
      }
    }, 1000);
  };

  const playSongAtIndex = async (index: number, devId: string) => {
    const song = playableSongs[index];
    if (!song?.spotifyUri) return;

    setVolume(accessToken, 100);

    const positionMs = song.startTimestamp * 1000;
    const success = await playTrack(accessToken, devId, song.spotifyUri, positionMs);

    if (success) {
      setIsPlaying(true);
      startTimerForSong();
    } else {
      setError(`Failed to play "${song.title}". Make sure Spotify is open.`);
    }
  };

  const advanceToNext = () => {
    const nextIndex = currentIndexRef.current + 1;
    if (nextIndex < playableSongs.length) {
      currentIndexRef.current = nextIndex;
      setCurrentIndex(nextIndex);
      if (deviceIdRef.current) {
        playSongAtIndex(nextIndex, deviceIdRef.current);
      }
    } else {
      setIsPlaying(false);
      setVolume(accessToken, 100);
      onEnd();
    }
  };

  // Fetch available devices
  useEffect(() => {
    const fetchDevices = async () => {
      const res = await fetch("https://api.spotify.com/v1/me/player/devices", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setDevices(data.devices || []);
        const active = data.devices?.find((d: SpotifyDevice) => d.is_active);
        if (active) {
          setSelectedDevice(active.id);
          deviceIdRef.current = active.id;
        } else if (data.devices?.length > 0) {
          setSelectedDevice(data.devices[0].id);
          deviceIdRef.current = data.devices[0].id;
        }
      } else {
        setError("Failed to fetch Spotify devices");
      }
      setLoading(false);
    };
    fetchDevices();
  }, [accessToken]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimer();
      clearFade();
      clearAdvanceTimeout();
      setVolume(accessToken, 100);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStart = () => {
    audioCtxRef.current = new AudioContext();
    if (deviceIdRef.current) {
      playSongAtIndex(0, deviceIdRef.current);
    }
  };

  const handleSkip = () => {
    if (currentIndexRef.current < playableSongs.length - 1) {
      clearTimer();
      clearFade();
      clearAdvanceTimeout();
      advanceToNext();
    }
  };

  const handlePrev = () => {
    if (currentIndexRef.current > 0) {
      clearTimer();
      clearFade();
      clearAdvanceTimeout();
      const prevIndex = currentIndexRef.current - 1;
      currentIndexRef.current = prevIndex;
      setCurrentIndex(prevIndex);
      if (deviceIdRef.current) {
        playSongAtIndex(prevIndex, deviceIdRef.current);
      }
    }
  };

  const handlePause = async () => {
    if (isPlaying) {
      await fetch("https://api.spotify.com/v1/me/player/pause", {
        method: "PUT",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      clearTimer();
      clearFade();
      setIsPlaying(false);
    } else {
      await fetch("https://api.spotify.com/v1/me/player/play", {
        method: "PUT",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setIsPlaying(true);
      startTimerForSong();
    }
  };

  const handleDeviceSelect = (id: string) => {
    setSelectedDevice(id);
    deviceIdRef.current = id;
  };

  const handleRefreshDevices = async () => {
    setLoading(true);
    const res = await fetch("https://api.spotify.com/v1/me/player/devices", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setDevices(data.devices || []);
    }
    setLoading(false);
  };

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4">
        <p className="text-red-500">{error}</p>
        <button
          onClick={() => { setError(null); handleRefreshDevices(); }}
          className="rounded-full bg-zinc-900 px-6 py-2 text-sm font-medium text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
        <p className="text-zinc-500">Finding your Spotify devices...</p>
      </div>
    );
  }

  if (!isPlaying && currentIndex === 0 && timeLeft === 60) {
    return (
      <div className="flex flex-col items-center gap-6">
        <p className="text-lg font-medium text-zinc-700">
          {playableSongs.length} songs ready
        </p>

        {devices.length === 0 ? (
          <div className="flex flex-col items-center gap-3">
            <p className="text-sm text-zinc-500">
              No Spotify devices found. Open Spotify on your computer or phone.
            </p>
            <button
              onClick={handleRefreshDevices}
              className="rounded-full bg-zinc-200 px-5 py-2 text-sm font-medium text-zinc-700"
            >
              Refresh devices
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-2">
              <p className="text-sm text-zinc-500">Play on:</p>
              <div className="flex flex-col gap-2">
                {devices.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => handleDeviceSelect(d.id)}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                      selectedDevice === d.id
                        ? "border-[#1DB954] bg-[#1DB954]/10 text-[#1DB954]"
                        : "border-zinc-200 text-zinc-600 hover:border-zinc-300"
                    }`}
                  >
                    {d.name} ({d.type})
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleStart}
              disabled={!selectedDevice}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1DB954] text-white shadow-lg transition-transform hover:scale-105 disabled:opacity-40"
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </button>
            <p className="text-sm text-zinc-400">Tap to start your power hour</p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-8">
      <div className="flex w-full items-center justify-between text-sm text-zinc-500">
        <span>
          Song {currentIndex + 1} of {playableSongs.length}
        </span>
        <span>
          {Math.floor((currentIndex / playableSongs.length) * 100)}% complete
        </span>
      </div>

      <div className="h-1 w-full rounded-full bg-zinc-100">
        <div
          className="h-1 rounded-full bg-[#1DB954] transition-all duration-500"
          style={{
            width: `${(currentIndex / playableSongs.length) * 100}%`,
          }}
        />
      </div>

      {currentSong && (
        <div className="flex flex-col items-center gap-4">
          {currentSong.albumArt && (
            <img
              src={currentSong.albumArt}
              alt=""
              className="h-48 w-48 rounded-2xl shadow-lg"
            />
          )}
          <div className="text-center">
            <p className="text-xl font-bold text-zinc-900">
              {currentSong.title}
            </p>
            <p className="text-zinc-500">{currentSong.artist}</p>
          </div>
        </div>
      )}

      <div className={`flex h-20 w-20 items-center justify-center rounded-full border-4 transition-colors ${
        timeLeft <= 5 ? "border-amber-400 animate-pulse" : "border-zinc-200"
      }`}>
        <span className={`text-2xl font-bold tabular-nums ${
          timeLeft <= 5 ? "text-amber-500" : "text-zinc-900"
        }`}>
          {timeLeft}
        </span>
      </div>

      {timeLeft === 0 && (
        <p className="text-lg font-bold text-amber-500 animate-bounce">DRINK!</p>
      )}

      <div className="flex items-center gap-6">
        <button
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 disabled:opacity-30"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
          </svg>
        </button>
        <button
          onClick={handlePause}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 text-white transition-colors hover:bg-zinc-700"
        >
          {isPlaying ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
        <button
          onClick={handleSkip}
          disabled={currentIndex === playableSongs.length - 1}
          className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 disabled:opacity-30"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
