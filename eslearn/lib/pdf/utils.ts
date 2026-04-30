import { pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

export type PageSize = {
  width: number;
  height: number;
};

export function getClickRatios(
  clientX: number,
  clientY: number,
  rect: DOMRect,
): { xRatio: number; yRatio: number } {
  return {
    xRatio: clampRatio((clientX - rect.left) / rect.width),
    yRatio: clampRatio((clientY - rect.top) / rect.height),
  };
}

function clampRatio(value: number) {
  return Math.min(1, Math.max(0, value));
}
