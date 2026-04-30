"use client";

import { useEffect, useRef, useState } from "react";
import { Howl } from "howler";

type AudioPlayerProps = {
  audioUrl: string;
  trackNumber: string;
  onClose: () => void;
};

const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

export function AudioPlayer({
  audioUrl,
  trackNumber,
  onClose,
}: AudioPlayerProps) {
  const soundRef = useRef<Howl | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [loop, setLoop] = useState(false);

  useEffect(() => {
    setIsOpen(false);
    const sound = new Howl({
      src: [audioUrl],
      html5: true,
      onload: () => {
        setDuration(sound.duration());
      },
      onend: () => {
        if (!sound.loop()) {
          setIsPlaying(false);
          setPosition(0);
        }
      },
      onplay: () => setIsPlaying(true),
      onpause: () => setIsPlaying(false),
      onstop: () => setIsPlaying(false),
    });

    soundRef.current = sound;
    const frame = window.requestAnimationFrame(() => setIsOpen(true));

    return () => {
      window.cancelAnimationFrame(frame);
      sound.unload();
      soundRef.current = null;
    };
  }, [audioUrl]);

  useEffect(() => {
    soundRef.current?.rate(speed);
  }, [speed]);

  useEffect(() => {
    soundRef.current?.loop(loop);
  }, [loop]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const sound = soundRef.current;
      if (!sound) {
        return;
      }
      const seek = sound.seek();
      if (typeof seek === "number") {
        setPosition(seek);
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, []);

  function togglePlayback() {
    const sound = soundRef.current;
    if (!sound) {
      return;
    }

    if (sound.playing()) {
      sound.pause();
      return;
    }

    sound.play();
  }

  function handleSeek(value: string) {
    const nextPosition = Number(value);
    setPosition(nextPosition);
    soundRef.current?.seek(nextPosition);
  }

  return (
    <div
      className={[
        "fixed bottom-5 right-5 z-50 w-[min(22rem,calc(100vw-2rem))]",
        "border border-stone-200 bg-white p-4 shadow-xl transition duration-200",
        isOpen ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-blue-700">
            Audio
          </p>
          <h2 className="mt-1 text-base font-semibold text-stone-950">
            Track {trackNumber}
          </h2>
        </div>
        <button
          className="flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
          type="button"
          onClick={onClose}
          aria-label="Close audio player"
        >
          X
        </button>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          className="h-10 min-w-20 rounded-md bg-stone-950 px-4 text-sm font-medium text-white transition hover:bg-stone-800"
          type="button"
          onClick={togglePlayback}
        >
          {isPlaying ? "Pause" : "Play"}
        </button>
        <div className="flex flex-1 flex-col gap-1">
          <input
            aria-label="Audio progress"
            className="w-full accent-blue-600"
            max={duration || 0}
            min={0}
            onChange={(event) => handleSeek(event.target.value)}
            step="0.1"
            type="range"
            value={Math.min(position, duration || position)}
          />
          <div className="flex justify-between text-xs tabular-nums text-stone-500">
            <span>{formatTime(position)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-md border border-stone-200 p-1">
          {SPEEDS.map((item) => (
            <button
              key={item}
              className={[
                "rounded px-2 py-1 text-xs font-medium transition",
                speed === item
                  ? "bg-blue-600 text-white"
                  : "text-stone-600 hover:bg-stone-100",
              ].join(" ")}
              type="button"
              onClick={() => setSpeed(item)}
            >
              {item}x
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input
            checked={loop}
            className="accent-blue-600"
            onChange={(event) => setLoop(event.target.checked)}
            type="checkbox"
          />
          Repeat
        </label>
      </div>
    </div>
  );
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "0:00";
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}
