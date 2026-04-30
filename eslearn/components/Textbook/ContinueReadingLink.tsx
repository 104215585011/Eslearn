"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadReadingProgress } from "@/lib/localNotebookStore";

type ContinueReadingLinkProps = {
  unitId: string;
  className: string;
  children: React.ReactNode;
  fallbackPage?: number;
};

export function ContinueReadingLink({
  unitId,
  className,
  children,
  fallbackPage = 1,
}: ContinueReadingLinkProps) {
  const [pageNum, setPageNum] = useState(fallbackPage);

  useEffect(() => {
    setPageNum(loadReadingProgress(window.localStorage, unitId) ?? fallbackPage);
  }, [fallbackPage, unitId]);

  return (
    <Link className={className} href={`/textbook/${unitId}/${pageNum}`}>
      {children}
    </Link>
  );
}
