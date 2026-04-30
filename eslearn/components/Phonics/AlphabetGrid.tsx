"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Howl } from "howler";
import type { AlphabetLetter } from "@/types";
import { LetterCard } from "./LetterCard";

type AlphabetGridProps = {
  letters: AlphabetLetter[];
};

export function AlphabetGrid({ letters }: AlphabetGridProps) {
  const soundRef = useRef<Howl | null>(null);
  const sequenceIndexRef = useRef(0);
  const [playingId, setPlayingId] = useState<number | null>(null);
  const [isSequencePlaying, setIsSequencePlaying] = useState(false);

  const playableLetters = useMemo(
    () => letters.filter((letter) => Boolean(letter.audio_path)),
    [letters],
  );

  useEffect(() => {
    return () => {
      soundRef.current?.unload();
    };
  }, []);

  function stopCurrent() {
    soundRef.current?.stop();
    soundRef.current?.unload();
    soundRef.current = null;
    setPlayingId(null);
  }

  function playLetter(letter: AlphabetLetter, onEnd?: () => void) {
    stopCurrent();
    if (!letter.audio_path) {
      return;
    }

    const sound = new Howl({
      src: [letter.audio_path],
      html5: true,
      onend: () => {
        setPlayingId(null);
        onEnd?.();
      },
      onstop: () => setPlayingId(null),
    });

    soundRef.current = sound;
    setPlayingId(letter.id);
    sound.play();
  }

  function playNextInSequence() {
    const letter = playableLetters[sequenceIndexRef.current];
    if (!letter) {
      setIsSequencePlaying(false);
      sequenceIndexRef.current = 0;
      return;
    }

    sequenceIndexRef.current += 1;
    playLetter(letter, playNextInSequence);
  }

  function toggleSequence() {
    if (isSequencePlaying) {
      setIsSequencePlaying(false);
      sequenceIndexRef.current = 0;
      stopCurrent();
      return;
    }

    setIsSequencePlaying(true);
    sequenceIndexRef.current = 0;
    playNextInSequence();
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {letters.map((letter) => (
          <LetterCard
            key={letter.id}
            letter={letter.letter}
            name={letter.name}
            exampleWord={letter.example_word ?? ""}
            exampleTranslation={letter.example_translation ?? ""}
            audioPath={letter.audio_path}
            isPlaying={playingId === letter.id}
            onClick={() => playLetter(letter)}
          />
        ))}
      </div>
      <div className="flex justify-center">
        <button
          className="h-11 rounded-md bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={playableLetters.length === 0}
          type="button"
          onClick={toggleSequence}
        >
          {isSequencePlaying ? "停止" : "全部顺序播放"}
        </button>
      </div>
    </div>
  );
}
