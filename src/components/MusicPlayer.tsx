import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  Music2,
  ListMusic,
} from "lucide-react";
import { duration } from "../lib/format";

export type Track = {
  id: number;
  title: string;
  artist: string;
  audio_url: string;
  cover_url: string | null;
  lyrics: string;
  plays: number;
};

export function MusicPlayer({
  tracks,
  compact = false,
  onPlay,
}: {
  tracks: Track[];
  compact?: boolean;
  onPlay?: (track: Track) => void;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [vol, setVol] = useState(0.8);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<"off" | "all" | "one">("all");
  const [levels, setLevels] = useState<number[]>(() => Array(28).fill(3));

  const track = tracks[idx];

  useEffect(() => {
    setIdx(0);
    setPlaying(false);
    setTime(0);
  }, [tracks.length]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = vol;
  }, [vol, idx]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      ctxRef.current?.close().catch(() => {});
    };
  }, []);

  function ensureAnalyser() {
    const audio = audioRef.current;
    if (!audio || analyserRef.current) return;
    try {
      const Ctx = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
      const ctx = new Ctx();
      const src = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser);
      analyser.connect(ctx.destination);
      analyserRef.current = analyser;
      ctxRef.current = ctx;
    } catch {
      /* visualizer unavailable — audio still plays */
    }
  }

  function loop() {
    const analyser = analyserRef.current;
    if (analyser) {
      const buf = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(buf);
      const step = Math.floor(buf.length / 28) || 1;
      const next = Array.from({ length: 28 }, (_, i) => {
        const v = buf[i * step] || 0;
        return Math.max(3, Math.round((v / 255) * 34));
      });
      setLevels(next);
    }
    rafRef.current = requestAnimationFrame(loop);
  }

  async function play() {
    const audio = audioRef.current;
    if (!audio || !track) return;
    ensureAnalyser();
    if (ctxRef.current?.state === "suspended") await ctxRef.current.resume().catch(() => {});
    try {
      await audio.play();
      setPlaying(true);
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(loop);
      onPlay?.(track);
    } catch {
      setPlaying(false);
    }
  }

  function pause() {
    audioRef.current?.pause();
    setPlaying(false);
    cancelAnimationFrame(rafRef.current);
  }

  function toggle() {
    if (playing) pause();
    else play();
  }

  function next(auto = false) {
    if (!tracks.length) return;
    if (repeat === "one" && auto) {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
      return;
    }
    const nextIdx = shuffle ? Math.floor(Math.random() * tracks.length) : (idx + 1) % tracks.length;
    if (nextIdx === 0 && repeat === "off" && auto) {
      setPlaying(false);
      return;
    }
    setIdx(nextIdx);
    setTime(0);
    setTimeout(() => {
      if (playing || auto) {
        const audio = audioRef.current;
        audio?.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
      }
    }, 40);
  }

  function prev() {
    if (!tracks.length) return;
    setIdx((i) => (i - 1 + tracks.length) % tracks.length);
    setTime(0);
    setTimeout(() => {
      if (playing) audioRef.current?.play().catch(() => {});
    }, 40);
  }

  function seek(e: React.MouseEvent<HTMLDivElement>) {
    const audio = audioRef.current;
    if (!audio || !dur) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * dur;
    setTime(audio.currentTime);
  }

  if (!track) {
    return (
      <div className="empty">
        <Music2 />
        <strong>No tracks yet</strong>
        <span>Upload a song to activate the player.</span>
      </div>
    );
  }

  return (
    <div className="player">
      <audio
        ref={audioRef}
        src={track.audio_url}
        preload="metadata"
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onEnded={() => next(true)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />

      <div className="player-main">
        <div className="player-cover">
          {track.cover_url ? <img src={track.cover_url} alt={track.title} /> : <Music2 style={{ margin: "auto", opacity: 0.5 }} />}
          {playing && (
            <div className="playing-bars">
              <i /> <i /> <i /> <i />
            </div>
          )}
        </div>
        <div className="player-info">
          <div className="player-title ellipsis">{track.title}</div>
          <div className="player-artist ellipsis">{track.artist || "Unknown artist"}</div>
          <div className="row" style={{ marginTop: 8, gap: 6 }}>
            <span className="status-dot" />
            <span className="tiny muted">Now playing · {duration(dur || 0)}</span>
          </div>
        </div>
      </div>

      <div>
        <div className="progress" onClick={seek} role="slider" aria-label="Seek" aria-valuenow={Math.round(time)} aria-valuemax={Math.round(dur || 0)}>
          <div className="progress-fill" style={{ width: `${dur ? (time / dur) * 100 : 0}%` }} />
        </div>
        <div className="player-time">
          <span>{duration(time)}</span>
          <span>{duration(dur || 0)}</span>
        </div>
      </div>

      <div className="player-controls">
        <button className={`ctrl ${shuffle ? "active" : ""}`} onClick={() => setShuffle((s) => !s)} aria-label="Shuffle" title="Shuffle">
          <Shuffle />
        </button>
        <button className="ctrl" onClick={prev} aria-label="Previous" title="Previous">
          <SkipBack />
        </button>
        <button className="ctrl play" onClick={toggle} aria-label={playing ? "Pause" : "Play"} title={playing ? "Pause" : "Play"}>
          {playing ? <Pause /> : <Play />}
        </button>
        <button className="ctrl" onClick={() => next(false)} aria-label="Next" title="Next">
          <SkipForward />
        </button>
        <button
          className={`ctrl ${repeat !== "off" ? "active" : ""}`}
          onClick={() => setRepeat((r) => (r === "off" ? "all" : r === "all" ? "one" : "off"))}
          aria-label="Repeat"
          title={`Repeat: ${repeat}`}
        >
          {repeat === "one" ? <Repeat1 /> : <Repeat />}
        </button>
        <span className="row" style={{ gap: 6, marginLeft: 8 }}>
          <Volume2 size={15} style={{ color: "var(--muted)" }} />
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={vol}
            onChange={(e) => setVol(Number(e.target.value))}
            style={{ width: 74, accentColor: "#9d4edd" }}
            aria-label="Volume"
          />
        </span>
      </div>

      {!compact && (
        <>
          <div className="visualizer" aria-hidden="true">
            {levels.map((h, i) => (
              <i key={i} style={{ height: `${playing ? h : 3}px` }} />
            ))}
          </div>

          {track.lyrics && (
            <div>
              <div className="row tiny muted" style={{ marginBottom: 6 }}>
                <ListMusic size={13} /> Lyrics
              </div>
              <div className="lyrics">{track.lyrics}</div>
            </div>
          )}

          {tracks.length > 1 && (
            <div className="playlist">
              <div className="row tiny muted" style={{ marginBottom: 2 }}>
                Playlist · {tracks.length} tracks
              </div>
              {tracks.map((t, i) => (
                <div
                  key={t.id}
                  className={`playlist-item ${i === idx ? "active" : ""}`}
                  onClick={() => {
                    setIdx(i);
                    setTime(0);
                    setTimeout(() => {
                      audioRef.current?.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
                      onPlay?.(t);
                    }, 40);
                  }}
                >
                  {t.cover_url ? <img className="pi-cover" src={t.cover_url} alt="" /> : <Music2 size={14} />}
                  <span className="ellipsis">{t.title}</span>
                  <span className="pi-time">{i === idx && playing ? "playing" : t.artist}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
