"use client";

import { useRef, useState } from "react";
import { Page } from "react-pdf";
import type { PageSize } from "@/lib/pdf/utils";
import type { PageMarker } from "@/types";
import { AnnotationLayer } from "./AnnotationLayer";
import { InteractionLayer } from "./InteractionLayer";
import { TranslationPopup } from "./TranslationPopup";

type SelectionPopup = {
  word: string;
  rect: DOMRect;
};

type PdfPageProps = {
  pageNumber: number;
  unitId: string;
  markers: PageMarker[];
  onAudioMarkerClick: (marker: PageMarker) => void;
};

export function PdfPage({
  pageNumber,
  unitId,
  markers,
  onAudioMarkerClick,
}: PdfPageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pageSize, setPageSize] = useState<PageSize | null>(null);
  const [selectionPopup, setSelectionPopup] = useState<SelectionPopup | null>(null);

  function handleMouseUp() {
    const selection = window.getSelection();
    const text = selection?.toString().trim();
    if (!text) return;
    const range = selection?.getRangeAt(0);
    if (!range) return;
    const rect = range.getBoundingClientRect();
    setSelectionPopup({ word: text, rect });
  }

  function handleRenderStart() {
    setPageSize(null);
  }

  function handleRenderSuccess() {
    const canvas = containerRef.current?.querySelector("canvas");

    if (!canvas) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    setPageSize({
      width: rect.width,
      height: rect.height,
    });
  }

  return (
    <div
      ref={containerRef}
      className="relative inline-block overflow-hidden bg-white shadow-sm ring-1 ring-stone-200"
      data-page-number={pageNumber}
      data-unit-id={unitId}
      onMouseUp={handleMouseUp}
    >
      <Page
        pageNumber={pageNumber}
        renderAnnotationLayer={false}
        renderTextLayer={true}
        onRenderError={() => setPageSize(null)}
        onLoadSuccess={handleRenderStart}
        onRenderSuccess={handleRenderSuccess}
      />
      {pageSize ? (
        <>
          <InteractionLayer
            pageWidth={pageSize.width}
            pageHeight={pageSize.height}
            markers={markers}
            onAudioMarkerClick={onAudioMarkerClick}
            onLayerClick={(xRatio, yRatio) => {
              console.log({ unitId, pageNumber, xRatio, yRatio });
            }}
          />
          <AnnotationLayer
            unitId={unitId}
            pageNum={pageNumber}
            pageWidth={pageSize.width}
            pageHeight={pageSize.height}
            pageElement={containerRef.current}
            markers={markers}
          />
        </>
      ) : null}

      {selectionPopup ? (
        <TranslationPopup
          word={selectionPopup.word}
          anchorRect={selectionPopup.rect}
          unitId={unitId}
          pageNum={pageNumber}
          onClose={() => setSelectionPopup(null)}
        />
      ) : null}
    </div>
  );
}
