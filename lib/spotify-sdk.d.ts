declare namespace Spotify {
  interface Player {
    connect(): Promise<boolean>;
    disconnect(): void;
    pause(): Promise<void>;
    resume(): Promise<void>;
    seek(positionMs: number): Promise<void>;
    setVolume(volume: number): Promise<void>;
    addListener(event: "ready", callback: (data: { device_id: string }) => void): void;
    addListener(event: "not_ready", callback: (data: { device_id: string }) => void): void;
    addListener(
      event: "initialization_error" | "authentication_error" | "account_error" | "playback_error",
      callback: (data: { message: string }) => void
    ): void;
    addListener(
      event: "player_state_changed",
      callback: (state: PlaybackState | null) => void
    ): void;
    removeListener(event: string): void;
  }

  interface PlaybackState {
    paused: boolean;
    position: number;
    duration: number;
    track_window: {
      current_track: Track;
      previous_tracks: Track[];
      next_tracks: Track[];
    };
  }

  interface Track {
    uri: string;
    id: string;
    name: string;
    artists: { name: string; uri: string }[];
    album: {
      name: string;
      uri: string;
      images: { url: string; height: number; width: number }[];
    };
    duration_ms: number;
  }

  interface PlayerInit {
    name: string;
    getOAuthToken: (cb: (token: string) => void) => void;
    volume?: number;
  }

  // Constructor
  var Player: {
    new (options: PlayerInit): Player;
  };
}
