"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { PageMarker, SelectionData, SelectionRect } from "@/types";

type AnnotationLayerProps = {
  unitId: string;
  pageNum: number;
  pageWidth: number;
  pageHeight: number;
  pageElement: HTMLDivElement | null;
  markers: PageMarker[];
};

type MenuState = {
  x: number;
  y: number;
  selection: SelectionData;
};

type DrawerState = {
  selection: SelectionData;
  word: string;
};

type SentenceState = {
  selection: SelectionData;
  x: number;
  y: number;
};

const LABELS = [
  { label: "Grammar", color: "#60a5fa" },
  { label: "Expression", color: "#34d399" },
  { label: "Culture", color: "#facc15" },
  { label: "Custom", color: "#d4d4d8" },
];

export function AnnotationLayer({
  unitId,
  pageNum,
  pageWidth,
  pageHeight,
  pageElement,
  markers,
}: AnnotationLayerProps) {
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [drawer, setDrawer] = useState<DrawerState | null>(null);
  const [sentence, setSentence] = useState<SentenceState | null>(null);
  const [savedAnnotations, setSavedAnnotations] = useState<PageMarker[]>([]);

  const annotationMarkers = useMemo(
    () =>
      [...markers, ...savedAnnotations].filter(
        (marker) => marker.marker_type === "annotation",
      ),
    [markers, savedAnnotations],
  );

  useEffect(() => {
    function handleSelectionChange() {
      window.setTimeout(() => {
        const selection = document.getSelection();
        if (!selection || selection.isCollapsed || !pageElement) {
          return;
        }

        const data = serializeSelection(selection, pageElement);
        if (!data) {
          return;
        }

        const viewport = getMenuPosition(selection, pageElement);
        if (!viewport) {
          return;
        }

        setMenu({ ...viewport, selection: data });
      }, 120);
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      if (target.closest("[data-annotation-ui='true']")) {
        return;
      }
      setMenu(null);
      setSentence(null);
    }

    document.addEventListener("selectionchange", handleSelectionChange);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [pageElement]);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-20"
        style={{ width: pageWidth, height: pageHeight }}
      >
        {annotationMarkers.flatMap((marker) =>
          (marker.metadata.selection_data?.rects ?? []).map((rect, index) => (
            <div
              key={`${marker.id}-${index}`}
              className="absolute rounded-sm opacity-40 mix-blend-multiply"
              style={{
                backgroundColor: marker.metadata.color ?? "#facc15",
                left: rect.x_ratio * pageWidth,
                top: rect.y_ratio * pageHeight,
                width: rect.width_ratio * pageWidth,
                height: rect.height_ratio * pageHeight,
              }}
            />
          )),
        )}
      </div>

      {menu ? (
        <ContextMenu
          menu={menu}
          onVocabulary={() => {
            setDrawer({
              selection: menu.selection,
              word: menu.selection.text,
            });
            setMenu(null);
          }}
          onSentence={() => {
            setSentence({
              selection: menu.selection,
              x: menu.x,
              y: menu.y,
            });
            setMenu(null);
          }}
        />
      ) : null}

      {drawer ? (
        <VocabularyDrawer
          drawer={drawer}
          pageNum={pageNum}
          unitId={unitId}
          onClose={() => setDrawer(null)}
        />
      ) : null}

      {sentence ? (
        <SentencePopover
          sentence={sentence}
          pageNum={pageNum}
          unitId={unitId}
          onClose={() => setSentence(null)}
          onSaved={(marker) => {
            setSavedAnnotations((current) => [...current, marker]);
            setSentence(null);
          }}
        />
      ) : null}
    </>
  );
}

function ContextMenu({
  menu,
  onVocabulary,
  onSentence,
}: {
  menu: MenuState;
  onVocabulary: () => void;
  onSentence: () => void;
}) {
  return (
    <div
      className="fixed z-[70] flex gap-1 rounded-md border border-stone-200 bg-white p-1 shadow-lg"
      data-annotation-ui="true"
      style={{ left: menu.x, top: menu.y }}
    >
      <button
        className="rounded px-3 py-2 text-sm font-medium text-stone-800 transition hover:bg-stone-100"
        type="button"
        onClick={onVocabulary}
      >
        + Vocab
      </button>
      <button
        className="rounded px-3 py-2 text-sm font-medium text-stone-800 transition hover:bg-stone-100"
        type="button"
        onClick={onSentence}
      >
        Mark sentence
      </button>
    </div>
  );
}

function VocabularyDrawer({
  drawer,
  unitId,
  pageNum,
  onClose,
}: {
  drawer: DrawerState;
  unitId: string;
  pageNum: number;
  onClose: () => void;
}) {
  const [word, setWord] = useState(drawer.word);
  const [definition, setDefinition] = useState("");
  const [contextSentence, setContextSentence] = useState(drawer.selection.text);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveVocabulary() {
    setSaving(true);
    setError(null);

    try {
      const supabase = createClient();
      if (!supabase) {
        throw new Error("Supabase env is missing.");
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("Please sign in to save vocabulary.");
      }

      const { error: insertError } = await supabase.from("vocabulary").insert({
        unit_id: unitId,
        user_id: user.id,
        page_num: pageNum,
        word,
        definition,
        context_sentence: contextSentence,
        notes,
        selection_data: drawer.selection,
      });
      if (insertError) {
        throw insertError;
      }
      onClose();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <aside
      className="fixed right-0 top-0 z-[80] flex h-screen w-80 flex-col border-l border-stone-200 bg-white shadow-2xl transition"
      data-annotation-ui="true"
    >
      <div className="border-b border-stone-200 px-4 py-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-stone-950">New vocabulary</h2>
          <button
            className="rounded px-2 py-1 text-sm text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
            type="button"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        <Field label="Word">
          <input
            className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            value={word}
            onChange={(event) => setWord(event.target.value)}
          />
        </Field>
        <Field label="Definition">
          <textarea
            className="min-h-20 w-full rounded-md border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            value={definition}
            onChange={(event) => setDefinition(event.target.value)}
          />
        </Field>
        <Field label="Example">
          <textarea
            className="min-h-20 w-full rounded-md border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            value={contextSentence}
            onChange={(event) => setContextSentence(event.target.value)}
          />
        </Field>
        <Field label="Notes">
          <textarea
            className="min-h-24 w-full rounded-md border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </Field>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </div>
      <div className="border-t border-stone-200 p-4">
        <button
          className="h-10 w-full rounded-md bg-blue-600 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={saving || !word.trim()}
          type="button"
          onClick={saveVocabulary}
        >
          {saving ? "Saving..." : "Save vocabulary"}
        </button>
      </div>
    </aside>
  );
}

function SentencePopover({
  sentence,
  unitId,
  pageNum,
  onClose,
  onSaved,
}: {
  sentence: SentenceState;
  unitId: string;
  pageNum: number;
  onClose: () => void;
  onSaved: (marker: PageMarker) => void;
}) {
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function saveSentence(label: string, color: string) {
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase env is missing.");
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("Please sign in to save annotations.");
      return;
    }

    const bounds = sentence.selection.bounding_rect;
    const payload = {
      unit_id: unitId,
      user_id: user.id,
      page_num: pageNum,
      marker_type: "annotation",
      x_ratio: bounds.x_ratio,
      y_ratio: bounds.y_ratio,
      width_ratio: bounds.width_ratio,
      height_ratio: bounds.height_ratio,
      metadata: {
        annotation_type: "sentence",
        label,
        color,
        text: sentence.selection.text,
        notes,
        selection_data: sentence.selection,
      },
    };

    try {
      const { data, error: insertError } = await supabase
        .from("page_markers")
        .insert(payload)
        .select("*")
        .single();

      if (insertError) {
        throw insertError;
      }

      onSaved({
        ...(data as PageMarker),
        metadata: (data as PageMarker).metadata ?? {},
      });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Save failed");
    }
  }

  return (
    <div
      className="fixed z-[75] w-72 rounded-md border border-stone-200 bg-white p-3 shadow-xl"
      data-annotation-ui="true"
      style={{ left: sentence.x, top: sentence.y }}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-stone-900">Sentence label</p>
        <button className="text-sm text-stone-500" type="button" onClick={onClose}>
          Close
        </button>
      </div>
      <textarea
        className="mt-3 min-h-16 w-full rounded-md border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
        placeholder="Optional notes"
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
      />
      <div className="mt-3 grid grid-cols-2 gap-2">
        {LABELS.map((item) => (
          <button
            key={item.label}
            className="rounded-md border border-stone-200 px-3 py-2 text-left text-sm transition hover:bg-stone-50"
            type="button"
            onClick={() => saveSentence(item.label, item.color)}
          >
            <span
              className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            {item.label}
          </button>
        ))}
      </div>
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-stone-700">{label}</span>
      {children}
    </label>
  );
}

function serializeSelection(
  selection: Selection,
  pageElement: HTMLDivElement,
): SelectionData | null {
  if (!selection.rangeCount) {
    return null;
  }

  const range = selection.getRangeAt(0);
  if (
    !pageElement.contains(range.commonAncestorContainer) &&
    !pageElement.contains(range.startContainer) &&
    !pageElement.contains(range.endContainer)
  ) {
    return null;
  }

  const pageRect = pageElement.getBoundingClientRect();
  const rects = Array.from(range.getClientRects())
    .map((rect) => rectToSelectionRect(rect, pageRect))
    .filter((rect) => rect.width_ratio > 0 && rect.height_ratio > 0);

  if (rects.length === 0) {
    return null;
  }

  const text = selection.toString().trim();
  if (!text) {
    return null;
  }

  return {
    text,
    rects,
    bounding_rect: rectsToBoundingRect(rects),
  };
}

function rectToSelectionRect(rect: DOMRect, pageRect: DOMRect): SelectionRect {
  const left = Math.max(rect.left, pageRect.left);
  const top = Math.max(rect.top, pageRect.top);
  const right = Math.min(rect.right, pageRect.right);
  const bottom = Math.min(rect.bottom, pageRect.bottom);

  return {
    x_ratio: (left - pageRect.left) / pageRect.width,
    y_ratio: (top - pageRect.top) / pageRect.height,
    width_ratio: Math.max(0, right - left) / pageRect.width,
    height_ratio: Math.max(0, bottom - top) / pageRect.height,
  };
}

function rectsToBoundingRect(rects: SelectionRect[]): SelectionRect {
  const left = Math.min(...rects.map((rect) => rect.x_ratio));
  const top = Math.min(...rects.map((rect) => rect.y_ratio));
  const right = Math.max(...rects.map((rect) => rect.x_ratio + rect.width_ratio));
  const bottom = Math.max(...rects.map((rect) => rect.y_ratio + rect.height_ratio));

  return {
    x_ratio: left,
    y_ratio: top,
    width_ratio: right - left,
    height_ratio: bottom - top,
  };
}

function getMenuPosition(
  selection: Selection,
  pageElement: HTMLDivElement,
): { x: number; y: number } | null {
  if (!selection.rangeCount) {
    return null;
  }

  const rect = selection.getRangeAt(0).getBoundingClientRect();
  const pageRect = pageElement.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    return null;
  }

  const menuWidth = 220;
  const menuHeight = 46;
  return {
    x: Math.min(window.innerWidth - menuWidth - 8, Math.max(8, rect.left)),
    y: Math.min(
      window.innerHeight - menuHeight - 8,
      Math.max(8, rect.top - menuHeight - 8, pageRect.top),
    ),
  };
}
