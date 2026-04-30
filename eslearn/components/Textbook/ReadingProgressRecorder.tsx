"use client";

import { useEffect } from "react";
import { saveReadingProgress } from "@/lib/localNotebookStore";

type ReadingProgressRecorderProps = {
  unitId: string;
  pageNum: number;
};

export function ReadingProgressRecorder({
  unitId,
  pageNum,
}: ReadingProgressRecorderProps) {
  useEffect(() => {
    saveReadingProgress(window.localStorage, unitId, pageNum);
  }, [pageNum, unitId]);

  return null;
}
