import { notFound } from "next/navigation";
import { MarkerManager } from "@/components/Admin/MarkerManager";
import { requireAdmin } from "@/lib/adminAuth";
import type { MarkerMetadata, PageMarker } from "@/types";

const LOCAL_TEST_PDF_URL = "/textbooks/aula-internacional-1-a1.pdf";

type MarkersPageProps = {
  params: {
    unitId: string;
  };
};

type RawMarker = Omit<PageMarker, "metadata"> & {
  metadata: MarkerMetadata | null;
};

export default async function AdminMarkersPage({ params }: MarkersPageProps) {
  const { supabase } = await requireAdmin();
  const [unitResult, markersResult, audioResult] = await Promise.all([
    supabase
      .from("units")
      .select("id,title,pdf_path,total_pages")
      .eq("id", params.unitId)
      .maybeSingle(),
    supabase
      .from("page_markers")
      .select("*")
      .eq("unit_id", params.unitId)
      .eq("marker_type", "audio_trigger")
      .order("page_num", { ascending: true }),
    supabase.storage.from("audio").list("", { limit: 200 }),
  ]);

  if (unitResult.error || !unitResult.data) {
    notFound();
  }

  const unit = unitResult.data;
  const pdfUrl = buildPdfUrl(unit.pdf_path);

  return (
    <main>
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">
          Markers
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-stone-950">
          {unit.title} 触发点确认
        </h1>
      </header>
      <div className="mt-6">
        <MarkerManager
          audioFiles={(audioResult.data ?? []).map((file) => `audio/${file.name}`)}
          initialMarkers={((markersResult.data ?? []) as RawMarker[]).map((marker) => ({
            ...marker,
            metadata: marker.metadata ?? {},
          }))}
          pdfUrl={pdfUrl}
          totalPages={unit.total_pages ?? 1}
          unitId={params.unitId}
        />
      </div>
    </main>
  );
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
