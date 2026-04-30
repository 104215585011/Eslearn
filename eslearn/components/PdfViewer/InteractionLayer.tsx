"use client";

import type { MouseEvent } from "react";
import { getClickRatios } from "@/lib/pdf/utils";
import type { PageMarker } from "@/types";

type InteractionLayerProps = {
  pageWidth: number;
  pageHeight: number;
  markers: PageMarker[];
  onLayerClick: (xRatio: number, yRatio: number) => void;
  onAudioMarkerClick?: (marker: PageMarker) => void;
};

export function InteractionLayer({
  pageWidth,
  pageHeight,
  markers,
  onLayerClick,
  onAudioMarkerClick,
}: InteractionLayerProps) {
  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const { xRatio, yRatio } = getClickRatios(
      event.clientX,
      event.clientY,
      rect,
    );

    console.log({ xRatio, yRatio });
    onLayerClick(xRatio, yRatio);
  }

  return (
    <div
      aria-label="PDF interaction layer"
      className="pointer-events-none absolute left-0 top-0 z-10 bg-transparent"
      onClick={handleClick}
      role="presentation"
      style={{
        width: pageWidth,
        height: pageHeight,
      }}
    >
      {markers
        .filter((marker) => marker.marker_type === "audio_trigger")
        .map((marker) => (
          <AudioMarkerButton
            key={marker.id}
            marker={marker}
            pageWidth={pageWidth}
            pageHeight={pageHeight}
            onClick={onAudioMarkerClick}
          />
        ))}
    </div>
  );
}

function AudioMarkerButton({
  marker,
  pageWidth,
  pageHeight,
  onClick,
}: {
  marker: PageMarker;
  pageWidth: number;
  pageHeight: number;
  onClick?: (marker: PageMarker) => void;
}) {
  const hasAudio = Boolean(marker.metadata.audio_path);

  function handleMarkerClick(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    if (!hasAudio) {
      return;
    }
    onClick?.(marker);
  }

  return (
    <button
      aria-label={`Audio trigger ${marker.metadata.track_number ?? ""}`}
      className={[
        "pointer-events-auto absolute flex h-6 w-6 items-center justify-center rounded-full border shadow-sm",
        "transition duration-150",
        hasAudio
          ? "cursor-pointer border-blue-500 bg-blue-600 text-white hover:scale-110 hover:bg-blue-700"
          : "cursor-default border-stone-400 bg-stone-300/70 text-stone-600 opacity-70",
      ].join(" ")}
      disabled={!hasAudio}
      onClick={handleMarkerClick}
      style={{
        left: marker.x_ratio * pageWidth,
        top: marker.y_ratio * pageHeight,
      }}
      title={marker.metadata.track_number ? `Track ${marker.metadata.track_number}` : "Audio"}
      type="button"
    >
      <HeadphonesIcon />
    </button>
  );
}

function HeadphonesIcon() {
  return (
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
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
      <path d="M4 14h3v6H5a1 1 0 0 1-1-1v-5Z" />
      <path d="M20 14h-3v6h2a1 1 0 0 0 1-1v-5Z" />
    </svg>
  );
}
