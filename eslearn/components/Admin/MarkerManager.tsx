"use client";

import { useMemo, useState } from "react";
import { Document, Page } from "react-pdf";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { createClient } from "@/lib/supabase/client";
import type { PageMarker } from "@/types";
import "@/lib/pdf/utils";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

type MarkerManagerProps = {
  unitId: string;
  pdfUrl: string;
  totalPages: number;
  initialMarkers: PageMarker[];
  audioFiles: string[];
};

export function MarkerManager({
  unitId,
  pdfUrl,
  totalPages,
  initialMarkers,
  audioFiles,
}: MarkerManagerProps) {
  const [pageNum, setPageNum] = useState(1);
  const [markers, setMarkers] = useState(initialMarkers);
  const [selectedMarker, setSelectedMarker] = useState<PageMarker | null>(null);
  const [newPoint, setNewPoint] = useState<{ x: number; y: number } | null>(null);
  const [trackNumber, setTrackNumber] = useState("");
  const [audioPath, setAudioPath] = useState(audioFiles[0] ?? "");

  const pageMarkers = useMemo(
    () => markers.filter((marker) => marker.page_num === pageNum),
    [markers, pageNum],
  );
  const confirmed = pageMarkers.filter((marker) => marker.metadata.confirmed).length;

  function onLoadSuccess(pdf: PDFDocumentProxy) {
    if (pdf.numPages && pageNum > pdf.numPages) {
      setPageNum(1);
    }
  }

  async function updateMarker(marker: PageMarker, metadata: PageMarker["metadata"]) {
    const supabase = createClient();
    if (!supabase) {
      return;
    }
    const { error } = await supabase
      .from("page_markers")
      .update({ metadata })
      .eq("id", marker.id);
    if (error) {
      return;
    }
    setMarkers((current) =>
      current.map((item) => (item.id === marker.id ? { ...item, metadata } : item)),
    );
    setSelectedMarker(null);
  }

  async function deleteMarker(marker: PageMarker) {
    const supabase = createClient();
    if (!supabase) {
      return;
    }
    const { error } = await supabase.from("page_markers").delete().eq("id", marker.id);
    if (error) {
      return;
    }
    setMarkers((current) => current.filter((item) => item.id !== marker.id));
    setSelectedMarker(null);
  }

  async function confirmAllPage() {
    await Promise.all(
      pageMarkers.map((marker) =>
        updateMarker(marker, { ...marker.metadata, confirmed: true }),
      ),
    );
  }

  async function addMarker() {
    if (!newPoint) {
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      return;
    }
    const payload = {
      unit_id: unitId,
      page_num: pageNum,
      marker_type: "audio_trigger",
      x_ratio: newPoint.x,
      y_ratio: newPoint.y,
      width_ratio: null,
      height_ratio: null,
      metadata: {
        track_number: trackNumber,
        audio_path: audioPath || null,
        confirmed: Boolean(audioPath),
      },
    };
    const { data, error } = await supabase
      .from("page_markers")
      .insert(payload)
      .select("*")
      .single();
    if (error || !data) {
      return;
    }
    setMarkers((current) => [...current, { ...(data as PageMarker), metadata: (data as PageMarker).metadata ?? {} }]);
    setNewPoint(null);
    setTrackNumber("");
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[9rem_1fr_20rem]">
      <aside className="rounded-md border border-stone-200 bg-white p-2 shadow-sm">
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
            <button
              key={page}
              className={[
                "rounded px-3 py-2 text-sm font-semibold",
                page === pageNum ? "bg-blue-700 text-white" : "bg-stone-100 text-stone-700",
              ].join(" ")}
              type="button"
              onClick={() => setPageNum(page)}
            >
              p.{page}
            </button>
          ))}
        </div>
      </aside>

      <section className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-stone-200 bg-white px-4 py-3 shadow-sm">
          <span className="text-sm font-semibold text-stone-700">
            Page {pageNum} / {totalPages} · 已确认 {confirmed} / 共 {pageMarkers.length}
          </span>
          <div className="flex gap-2">
            <button className="rounded-md border border-stone-300 px-3 py-2 text-sm font-semibold" type="button" onClick={() => setPageNum(Math.max(1, pageNum - 1))}>
              上一页
            </button>
            <button className="rounded-md border border-stone-300 px-3 py-2 text-sm font-semibold" type="button" onClick={() => setPageNum(Math.min(totalPages, pageNum + 1))}>
              下一页
            </button>
            <button className="rounded-md bg-blue-700 px-3 py-2 text-sm font-semibold text-white" type="button" onClick={confirmAllPage}>
              全部确认本页
            </button>
          </div>
        </div>
        <div
          className="relative mx-auto w-fit overflow-hidden rounded-md border border-stone-200 bg-white shadow-sm"
          onClick={(event) => {
            if (event.target !== event.currentTarget) {
              return;
            }
            const rect = event.currentTarget.getBoundingClientRect();
            setNewPoint({
              x: (event.clientX - rect.left) / rect.width,
              y: (event.clientY - rect.top) / rect.height,
            });
          }}
        >
          <Document file={pdfUrl} onLoadSuccess={onLoadSuccess}>
            <Page
              pageNumber={pageNum}
              width={720}
            />
          </Document>
          <div className="absolute inset-0">
            {pageMarkers.map((marker) => (
              <button
                key={marker.id}
                className={[
                  "absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-xs font-bold shadow",
                  marker.metadata.audio_path
                    ? marker.metadata.confirmed
                      ? "border-blue-700 bg-blue-600 text-white"
                      : "border-amber-600 bg-amber-500 text-white"
                    : "border-stone-400 bg-stone-300 text-stone-700",
                ].join(" ")}
                style={{
                  left: `${marker.x_ratio * 100}%`,
                  top: `${marker.y_ratio * 100}%`,
                }}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setSelectedMarker(marker);
                }}
              >
                ♪
              </button>
            ))}
          </div>
        </div>
      </section>

      <aside className="rounded-md border border-stone-200 bg-white p-4 shadow-sm">
        {selectedMarker ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-stone-950">触发点</h2>
            <p className="text-sm text-stone-600">
              轨道：{selectedMarker.metadata.track_number ?? "未设置"}
            </p>
            <select
              className="h-10 w-full rounded-md border border-stone-300 px-3 text-sm"
              value={selectedMarker.metadata.audio_path ?? ""}
              onChange={(event) =>
                updateMarker(selectedMarker, {
                  ...selectedMarker.metadata,
                  audio_path: event.target.value || null,
                })
              }
            >
              <option value="">无音频</option>
              {audioFiles.map((file) => (
                <option key={file} value={file}>{file}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <button className="rounded-md bg-blue-700 px-3 py-2 text-sm font-semibold text-white" type="button" onClick={() => updateMarker(selectedMarker, { ...selectedMarker.metadata, confirmed: true })}>
                确认
              </button>
              <button className="rounded-md border border-red-300 px-3 py-2 text-sm font-semibold text-red-700" type="button" onClick={() => deleteMarker(selectedMarker)}>
                删除
              </button>
            </div>
          </div>
        ) : newPoint ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-stone-950">添加触发点</h2>
            <input className="h-10 w-full rounded-md border border-stone-300 px-3 text-sm" placeholder="轨道编号" value={trackNumber} onChange={(event) => setTrackNumber(event.target.value)} />
            <select className="h-10 w-full rounded-md border border-stone-300 px-3 text-sm" value={audioPath} onChange={(event) => setAudioPath(event.target.value)}>
              <option value="">无音频</option>
              {audioFiles.map((file) => (
                <option key={file} value={file}>{file}</option>
              ))}
            </select>
            <button className="rounded-md bg-slate-900 px-3 py-2 text-sm font-semibold text-white" type="button" onClick={addMarker}>
              保存
            </button>
          </div>
        ) : (
          <p className="text-sm leading-6 text-stone-500">
            点击触发点确认、删除或修改音频；点击页面空白区域可添加新触发点。
          </p>
        )}
      </aside>
    </div>
  );
}
