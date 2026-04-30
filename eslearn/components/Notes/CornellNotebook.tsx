"use client";

import Link from "next/link";
import { useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { PageMarker, Unit, UnitNote, VocabularyEntry } from "@/types";
import { RichTextEditor } from "./RichTextEditor";

type CornellNotebookProps = {
  unit: Unit | null;
  unitId: string;
  vocabulary: VocabularyEntry[];
  annotations: PageMarker[];
  note: UnitNote | null;
};

export function CornellNotebook({
  unit,
  unitId,
  vocabulary,
  annotations,
  note,
}: CornellNotebookProps) {
  const saveNoteField = useCallback(
    async (
      field: "free_note" | "summary",
      content: Record<string, unknown>,
    ) => {
      const supabase = createClient();
      if (!supabase) {
        throw new Error("Supabase env is missing.");
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("Please sign in to save notes.");
      }

      const { error } = await supabase.from("notes").upsert(
        {
          unit_id: unitId,
          user_id: user.id,
          [field]: content,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,unit_id" },
      );

      if (error) {
        throw error;
      }
    },
    [unitId],
  );

  return (
    <main className="min-h-screen bg-stone-100">
      <header className="bg-blue-700 px-6 py-5 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.16em] text-blue-100">
              Cornell notes
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">
              {unit?.title ?? "Unit notes"}
            </h1>
            {unit?.subtitle ? (
              <p className="mt-1 text-sm text-blue-100">{unit.subtitle}</p>
            ) : null}
          </div>
          <Link
            className="rounded-md bg-white px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-50"
            href={`/textbook/${unitId}/1`}
          >
            Textbook
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-0 border-x border-stone-200 bg-white lg:grid-cols-[30%_70%]">
        <aside className="border-b border-stone-200 bg-stone-50 p-5 lg:border-b-0 lg:border-r">
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-stone-500">
            Keywords
          </h2>
          <section className="mt-4">
            <h3 className="text-sm font-semibold text-stone-900">Vocabulary</h3>
            <div className="mt-3 flex flex-col gap-2">
              {vocabulary.length ? (
                vocabulary.map((item) => (
                  <KeywordLink
                    key={item.id}
                    href={`/textbook/${unitId}/${item.page_num ?? 1}`}
                    label={item.word}
                    meta={`p.${item.page_num ?? 1}`}
                  />
                ))
              ) : (
                <p className="text-sm text-stone-500">No vocabulary yet.</p>
              )}
            </div>
          </section>
          <section className="mt-6">
            <h3 className="text-sm font-semibold text-stone-900">Sentences</h3>
            <div className="mt-3 flex flex-col gap-2">
              {annotations.length ? (
                annotations.map((item) => (
                  <KeywordLink
                    key={item.id}
                    href={`/textbook/${unitId}/${item.page_num}`}
                    label={item.metadata.text ?? "Marked sentence"}
                    meta={item.metadata.label ?? "annotation"}
                  />
                ))
              ) : (
                <p className="text-sm text-stone-500">No sentence marks yet.</p>
              )}
            </div>
          </section>
        </aside>

        <section className="p-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-stone-500">
            Notes
          </h2>
          <div className="mt-4 grid gap-4">
            {vocabulary.map((item) => (
              <VocabCard key={item.id} item={item} unitId={unitId} />
            ))}
            {annotations.map((item) => (
              <SentenceCard key={item.id} marker={item} unitId={unitId} />
            ))}
          </div>
          <div className="mt-6">
            <RichTextEditor
              key={`free-note-${note?.updated_at ?? "empty"}`}
              initialContent={note?.free_note ?? null}
              placeholder="Write free notes for this unit..."
              onSave={(content) => saveNoteField("free_note", content)}
            />
          </div>
        </section>
      </div>

      <section className="mx-auto max-w-7xl border-x border-b border-yellow-200 bg-yellow-50 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-yellow-800">
          Summary
        </h2>
        <div className="mt-4">
          <RichTextEditor
            key={`summary-${note?.updated_at ?? "empty"}`}
            initialContent={note?.summary ?? null}
            placeholder="Summarize the chapter in your own words..."
            onSave={(content) => saveNoteField("summary", content)}
          />
        </div>
      </section>
    </main>
  );
}

function KeywordLink({
  href,
  label,
  meta,
}: {
  href: string;
  label: string;
  meta: string;
}) {
  return (
    <Link
      className="group flex items-start justify-between gap-3 border-b border-stone-200 py-2 text-sm transition hover:border-blue-500"
      href={href}
    >
      <span className="line-clamp-2 text-stone-800 group-hover:text-blue-700">
        {label}
      </span>
      <span className="shrink-0 text-xs text-stone-500">{meta}</span>
    </Link>
  );
}

function VocabCard({
  item,
  unitId,
}: {
  item: VocabularyEntry;
  unitId: string;
}) {
  return (
    <article className="border border-stone-200 bg-white shadow-sm">
      <div className="flex border-l-[3px] border-blue-600 p-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-stone-950">{item.word}</h3>
          {item.definition ? (
            <p className="mt-2 text-sm leading-6 text-stone-700">{item.definition}</p>
          ) : null}
          {item.context_sentence ? (
            <p className="mt-2 text-sm italic leading-6 text-stone-600">
              {item.context_sentence}
            </p>
          ) : null}
          {item.notes ? (
            <p className="mt-2 text-sm leading-6 text-stone-500">{item.notes}</p>
          ) : null}
        </div>
        <Link
          className="ml-4 h-fit shrink-0 rounded bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
          href={`/textbook/${unitId}/${item.page_num ?? 1}`}
        >
          p.{item.page_num ?? 1}
        </Link>
      </div>
    </article>
  );
}

function SentenceCard({
  marker,
  unitId,
}: {
  marker: PageMarker;
  unitId: string;
}) {
  return (
    <article className="border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span
            className="inline-flex rounded-full px-2 py-1 text-xs font-medium text-stone-900"
            style={{ backgroundColor: marker.metadata.color ?? "#facc15" }}
          >
            {marker.metadata.label ?? "Annotation"}
          </span>
          <p className="mt-3 text-sm leading-6 text-stone-800">
            {marker.metadata.text ?? "Marked sentence"}
          </p>
          {marker.metadata.notes ? (
            <p className="mt-2 text-sm text-stone-500">{marker.metadata.notes}</p>
          ) : null}
        </div>
        <Link
          className="shrink-0 rounded bg-stone-100 px-2 py-1 text-xs font-medium text-stone-700 transition hover:bg-stone-200"
          href={`/textbook/${unitId}/${marker.page_num}`}
        >
          p.{marker.page_num}
        </Link>
      </div>
    </article>
  );
}
