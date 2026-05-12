"use client";

import { useEffect, useRef, useState } from "react";
import { saveVocabulary } from "@/app/actions/vocabulary";

type Props = {
  word: string;
  anchorRect: DOMRect;
  unitId: string;
  pageNum: number;
  onClose: () => void;
};

export function TranslationPopup({ word, anchorRect, unitId, pageNum, onClose }: Props) {
  const [translation, setTranslation] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: word }),
    })
      .then((r) => r.json())
      .then((data: { translation?: string }) => {
        if (!cancelled) {
          setTranslation(data.translation ?? null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [word]);

  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [onClose]);

  async function handleSave() {
    if (!translation) return;
    setSaving(true);
    try {
      await saveVocabulary({ unitId, pageNum, word, definition: translation });
      setSaved(true);
    } catch {
      // silent — could add a toast here later
    } finally {
      setSaving(false);
    }
  }

  const top = anchorRect.top + window.scrollY - 8;
  const left = anchorRect.left + anchorRect.width / 2;

  return (
    <div
      ref={ref}
      className="fixed z-50 w-52 rounded-lg border border-stone-200 bg-white shadow-xl"
      style={{ top, left, transform: "translate(-50%, -100%)" }}
    >
      <div className="flex items-center justify-between border-b border-stone-100 px-3 py-2">
        <span className="font-semibold text-stone-900 text-sm truncate">{word}</span>
        <button
          className="ml-2 shrink-0 text-stone-400 hover:text-stone-700 text-xs"
          onClick={onClose}
          type="button"
          aria-label="关闭"
        >
          ✕
        </button>
      </div>

      <div className="px-3 py-2 min-h-8 flex items-center">
        {loading ? (
          <span className="text-xs text-stone-400">翻译中…</span>
        ) : translation ? (
          <span className="text-sm text-stone-700">{translation}</span>
        ) : (
          <span className="text-xs text-red-500">翻译失败，请重试</span>
        )}
      </div>

      {translation && (
        <div className="border-t border-stone-100 px-3 py-2">
          {saved ? (
            <p className="text-center text-xs text-green-600 font-medium">已保存到生词本 ✓</p>
          ) : (
            <button
              className="w-full rounded-md bg-blue-600 px-2 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
              disabled={saving}
              onClick={handleSave}
              type="button"
            >
              {saving ? "保存中…" : "保存到生词本"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
