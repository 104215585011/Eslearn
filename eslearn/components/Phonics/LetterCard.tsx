"use client";

type LetterCardProps = {
  letter: string;
  name: string;
  exampleWord: string;
  exampleTranslation: string;
  audioPath: string | null;
  isPlaying: boolean;
  onClick: () => void;
};

export function LetterCard({
  letter,
  name,
  exampleWord,
  exampleTranslation,
  audioPath,
  isPlaying,
  onClick,
}: LetterCardProps) {
  return (
    <button
      className={[
        "relative min-h-40 rounded-md border bg-white p-4 text-left shadow-sm transition",
        "hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md",
        isPlaying
          ? "animate-pulse border-blue-600 ring-2 ring-blue-100"
          : "border-stone-200",
      ].join(" ")}
      type="button"
      onClick={onClick}
    >
      {!audioPath ? (
        <span
          aria-label="No audio yet"
          className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-stone-100 text-stone-400"
          title="No audio yet"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path d="M11 5 6 9H3v6h3l5 4V5Z" />
            <path d="m16 9 5 5" />
            <path d="m21 9-5 5" />
          </svg>
        </span>
      ) : null}
      <span className="block text-center text-6xl font-semibold text-stone-950">
        {letter}
      </span>
      <span className="mt-2 block text-center text-sm font-medium text-blue-700">
        {name}
      </span>
      <span className="mt-5 block border-t border-stone-100 pt-3 text-sm text-stone-600">
        <span className="font-medium text-stone-900">{exampleWord}</span>
        {exampleTranslation ? ` · ${exampleTranslation}` : ""}
      </span>
    </button>
  );
}
