import { AudioManager } from "@/components/Admin/AudioManager";
import { requireAdmin } from "@/lib/adminAuth";

export default async function AdminAudioPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.storage.from("audio").list("", {
    limit: 200,
    sortBy: { column: "created_at", order: "desc" },
  });

  if (error) {
    console.error("Failed to list audio files", error);
  }

  return (
    <main>
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">
          Audio
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-stone-950">音频素材管理</h1>
      </header>
      <div className="mt-6">
        <AudioManager initialFiles={data ?? []} />
      </div>
    </main>
  );
}
