import { CornellNotebook } from "@/components/Notes/CornellNotebook";
import { createClient } from "@/lib/supabase/server";
import type { MarkerMetadata, PageMarker, Unit, UnitNote, VocabularyEntry } from "@/types";

type NotesPageProps = {
  params: {
    unitId: string;
  };
};

type RawVocabulary = Omit<VocabularyEntry, "selection_data"> & {
  selection_data?: VocabularyEntry["selection_data"];
};

type RawMarker = Omit<PageMarker, "metadata"> & {
  metadata: MarkerMetadata | null;
};

export default async function NotesPage({ params }: NotesPageProps) {
  const { unit, vocabulary, annotations, note } = await loadNotebookData(
    params.unitId,
  );

  return (
    <CornellNotebook
      unit={unit}
      unitId={params.unitId}
      vocabulary={vocabulary}
      annotations={annotations}
      note={note}
    />
  );
}

async function loadNotebookData(unitId: string): Promise<{
  unit: Unit | null;
  vocabulary: VocabularyEntry[];
  annotations: PageMarker[];
  note: UnitNote | null;
}> {
  const supabase = createClient();

  if (!supabase) {
    return {
      unit: null,
      vocabulary: [],
      annotations: [],
      note: null,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      unit: null,
      vocabulary: [],
      annotations: [],
      note: null,
    };
  }

  const [unitResult, vocabularyResult, annotationResult, noteResult] =
    await Promise.all([
      supabase.from("units").select("*").eq("id", unitId).maybeSingle(),
      supabase
        .from("vocabulary")
        .select("*")
        .eq("unit_id", unitId)
        .eq("user_id", user.id)
        .order("page_num", { ascending: true }),
      supabase
        .from("page_markers")
        .select("*")
        .eq("unit_id", unitId)
        .eq("marker_type", "annotation")
        .eq("user_id", user.id)
        .order("page_num", { ascending: true }),
      supabase
        .from("notes")
        .select("*")
        .eq("unit_id", unitId)
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

  if (unitResult.error) {
    console.error("Failed to load unit", unitResult.error);
  }
  if (vocabularyResult.error) {
    console.error("Failed to load vocabulary", vocabularyResult.error);
  }
  if (annotationResult.error) {
    console.error("Failed to load annotations", annotationResult.error);
  }
  if (noteResult.error) {
    console.error("Failed to load notes", noteResult.error);
  }

  return {
    unit: (unitResult.data as Unit | null) ?? null,
    vocabulary: ((vocabularyResult.data ?? []) as RawVocabulary[]).map((item) => ({
      ...item,
      selection_data: item.selection_data ?? null,
    })),
    annotations: ((annotationResult.data ?? []) as RawMarker[]).map((marker) => ({
      ...marker,
      metadata: marker.metadata ?? {},
    })),
    note: (noteResult.data as UnitNote | null) ?? null,
  };
}
