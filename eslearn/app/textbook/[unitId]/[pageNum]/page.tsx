import Link from "next/link";
import { PdfViewer } from "@/components/PdfViewer/PdfViewer";
import { createClient } from "@/lib/supabase/server";
import type { MarkerMetadata, MarkerType, PageMarker } from "@/types";

const LOCAL_TEST_PDF_URL = "/textbooks/aula-internacional-1-a1.pdf";

type TextbookPageProps = {
  params: {
    unitId: string;
    pageNum: string;
  };
};

type RawMarker = {
  id: string;
  unit_id: string | null;
  page_num: number;
  marker_type: MarkerType;
  x_ratio: number;
  y_ratio: number;
  width_ratio: number | null;
  height_ratio: number | null;
  metadata: MarkerMetadata | null;
  created_at: string | null;
};

export default async function TextbookPage({ params }: TextbookPageProps) {
  const pageNumber = Number.parseInt(params.pageNum, 10);
  const currentPage = Number.isNaN(pageNumber) ? 1 : pageNumber;
  const [markers, unit] = await Promise.all([
    getPageMarkers(params.unitId, currentPage),
    getUnit(params.unitId),
  ]);
  await recordReadingProgress(params.unitId, currentPage, unit?.total_pages ?? null);
  const pdfUrl = buildPdfUrl(unit?.pdf_path ?? null);

  return (
    <main className="min-h-screen bg-stone-100">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <Link
              href="/"
              className="text-sm font-medium text-emerald-700 transition hover:text-emerald-900"
            >
              EsLearn
            </Link>
            <h1 className="mt-1 text-lg font-semibold text-stone-950">
              Textbook reader
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <Link
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
              href={`/notes/${params.unitId}`}
            >
              Notebook
            </Link>
            <div className="text-right text-sm text-stone-600">
              <p>Unit: {params.unitId}</p>
              <p>Page: {currentPage}</p>
            </div>
          </div>
        </div>
      </header>

      <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <nav className="mb-4 flex items-center justify-center gap-3">
          <Link
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
            href={`/textbook/${params.unitId}/${Math.max(1, currentPage - 1)}`}
          >
            Previous
          </Link>
          <span className="text-sm text-stone-600">Page {currentPage}</span>
          <Link
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
            href={`/textbook/${params.unitId}/${currentPage + 1}`}
          >
            Next
          </Link>
        </nav>
        <PdfViewer
          pdfUrl={pdfUrl}
          unitId={params.unitId}
          markers={markers}
          currentPage={currentPage}
        />
      </section>
    </main>
  );
}

async function getPageMarkers(
  unitId: string,
  pageNum: number,
): Promise<PageMarker[]> {
  const supabase = createClient();

  if (!supabase) {
    return [];
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("page_markers")
    .select("*")
    .eq("unit_id", unitId)
    .eq("page_num", pageNum)
    .or(`marker_type.eq.audio_trigger,and(marker_type.eq.annotation,user_id.eq.${user?.id ?? "00000000-0000-0000-0000-000000000000"})`);

  if (error) {
    console.error("Failed to load page markers", error);
    return [];
  }

  return ((data ?? []) as RawMarker[]).map((marker) => ({
    ...marker,
    metadata: marker.metadata ?? {},
  }));
}

async function getUnit(unitId: string) {
  const supabase = createClient();

  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from("units")
    .select("id,total_pages,pdf_path")
    .eq("id", unitId)
    .maybeSingle();

  if (error) {
    console.error("Failed to load unit page count", error);
    return null;
  }

  return data as {
    id: string;
    total_pages: number | null;
    pdf_path: string | null;
  } | null;
}

function buildPdfUrl(pdfPath: string | null | undefined) {
  if (!pdfPath) {
    return process.env.NEXT_PUBLIC_TEST_PDF_URL ?? LOCAL_TEST_PDF_URL;
  }

  if (pdfPath.startsWith("http") || pdfPath.startsWith("/")) {
    return pdfPath;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    return process.env.NEXT_PUBLIC_TEST_PDF_URL ?? LOCAL_TEST_PDF_URL;
  }

  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/textbooks/${pdfPath}`;
}

async function recordReadingProgress(
  unitId: string,
  pageNum: number,
  totalPages: number | null,
) {
  const supabase = createClient();

  if (!supabase) {
    return;
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return;
  }

  const { error } = await supabase.from("reading_progress").upsert(
    {
      unit_id: unitId,
      user_id: user.id,
      last_page: pageNum,
      total_pages: totalPages,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,unit_id" },
  );

  if (error) {
    console.error("Failed to update reading progress", error);
  }
}
