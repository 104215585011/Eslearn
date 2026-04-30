"use client";

import { useMemo, useState } from "react";
import { Document } from "react-pdf";
import type { PDFDocumentProxy } from "pdfjs-dist";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import "@/lib/pdf/utils";
import { AudioPlayer } from "@/components/AudioPlayer/AudioPlayer";
import type { PageMarker } from "@/types";
import { PdfPage } from "./PdfPage";

type PdfViewerProps = {
  pdfUrl: string;
  unitId: string;
  markers: PageMarker[];
  currentPage?: number;
};

export function PdfViewer({
  pdfUrl,
  unitId,
  markers,
  currentPage,
}: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [activeMarker, setActiveMarker] = useState<PageMarker | null>(null);

  const markersByPage = useMemo(() => {
    const grouped = new Map<number, PageMarker[]>();
    markers.forEach((marker) => {
      const pageMarkers = grouped.get(marker.page_num) ?? [];
      pageMarkers.push(marker);
      grouped.set(marker.page_num, pageMarkers);
    });
    return grouped;
  }, [markers]);

  function handleLoadSuccess(pdf: PDFDocumentProxy) {
    setNumPages(pdf.numPages);
  }

  const pagesToRender = useMemo(() => {
    if (currentPage) {
      return [currentPage];
    }

    return Array.from({ length: numPages ?? 0 }, (_, index) => index + 1);
  }, [currentPage, numPages]);

  return (
    <div className="w-full">
      <Document
        file={pdfUrl}
        loading={<ReaderState label="Loading textbook PDF" />}
        error={<ReaderState label="PDF failed to load. Check the file URL." />}
        onLoadSuccess={handleLoadSuccess}
      >
        <div className="flex flex-col items-center gap-8">
          {pagesToRender.map((pageNumber) => (
            <PdfPage
              key={`${unitId}-${pageNumber}`}
              pageNumber={pageNumber}
              unitId={unitId}
              markers={markersByPage.get(pageNumber) ?? []}
              onAudioMarkerClick={setActiveMarker}
            />
          ))}
        </div>
      </Document>

      {activeMarker?.metadata.audio_path ? (
        <AudioPlayer
          key={activeMarker.id}
          audioUrl={activeMarker.metadata.audio_path}
          trackNumber={activeMarker.metadata.track_number ?? "unknown"}
          onClose={() => setActiveMarker(null)}
        />
      ) : null}
    </div>
  );
}

function ReaderState({ label }: { label: string }) {
  return (
    <div className="flex min-h-64 items-center justify-center border border-dashed border-stone-300 bg-white px-6 text-sm text-stone-600">
      {label}
    </div>
  );
}
