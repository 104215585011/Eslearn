import Link from "next/link";
import { markerStats } from "@/lib/adminTools";
import { requireAdmin } from "@/lib/adminAuth";

type MarkerRow = {
  metadata: {
    confirmed?: boolean;
    audio_path?: string | null;
  } | null;
};

export default async function AdminPage() {
  const { supabase } = await requireAdmin();

  const [unitsResult, markersResult, vocabularyResult, audioResult] =
    await Promise.all([
      supabase.from("units").select("id,pdf_path,total_pages", { count: "exact" }),
      supabase
        .from("page_markers")
        .select("metadata")
        .eq("marker_type", "audio_trigger"),
      supabase.from("vocabulary").select("id", { count: "exact", head: true }),
      supabase.storage.from("audio").list("", { limit: 100 }),
    ]);

  const stats = markerStats(
    ((markersResult.data ?? []) as MarkerRow[]).map((marker) => ({
      metadata: marker.metadata ?? {},
    })),
  );
  const audioFiles = audioResult.data ?? [];

  return (
    <main>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">
            Admin
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-stone-950">数据概览</h1>
        </div>
        <Link
          className="inline-flex h-10 items-center rounded-md bg-slate-900 px-4 text-sm font-semibold text-white"
          href="/admin/units/new"
        >
          上传新教材
        </Link>
      </header>

      <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Metric label="单元总数" value={String(unitsResult.count ?? 0)} />
        <Metric
          label="触发点"
          value={`${stats.confirmed}/${stats.total}`}
          detail={`${stats.pending} 待确认 · ${stats.missingAudio} 无音频`}
        />
        <Metric label="音频文件" value={String(audioFiles.length)} />
        <Metric label="生词总数" value={String(vocabularyResult.count ?? 0)} />
      </section>

      <section className="mt-6 rounded-md border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-stone-950">待确认触发点</h2>
        <p className="mt-2 text-sm text-stone-600">
          从单元管理进入对应单元的触发点确认界面，处理橙色待确认标记。
        </p>
        <Link
          className="mt-4 inline-flex h-10 items-center rounded-md border border-stone-300 px-4 text-sm font-semibold text-stone-700"
          href="/admin/units"
        >
          查看单元
        </Link>
      </section>
    </main>
  );
}

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="rounded-md border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-stone-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-stone-950">{value}</p>
      {detail ? <p className="mt-2 text-xs text-stone-500">{detail}</p> : null}
    </div>
  );
}
