import { VocabularyBrowser } from "@/components/Vocabulary/VocabularyBrowser";
import { createClient } from "@/lib/supabase/server";
import type { Unit, VocabularyEntry } from "@/types";

const EMPTY_USER_ID = "00000000-0000-0000-0000-000000000000";

async function getVocabularyPageData() {
  const supabase = createClient();

  if (!supabase) {
    return { entries: [], units: [] };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [vocabularyResult, unitsResult] = await Promise.all([
    supabase
      .from("vocabulary")
      .select("*")
      .eq("user_id", user?.id ?? EMPTY_USER_ID)
      .order("created_at", { ascending: false }),
    supabase.from("units").select("id,title").order("created_at", { ascending: true }),
  ]);

  if (vocabularyResult.error) {
    console.error("Failed to load vocabulary", vocabularyResult.error);
  }
  if (unitsResult.error) {
    console.error("Failed to load units for vocabulary", unitsResult.error);
  }

  return {
    entries: (vocabularyResult.data ?? []) as VocabularyEntry[],
    units: ((unitsResult.data ?? []) as Pick<Unit, "id" | "title">[]).map((unit) => ({
      id: unit.id,
      title: unit.title,
    })),
  };
}

export default async function VocabularyPage() {
  const { entries, units } = await getVocabularyPageData();

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-10">
      <section className="mx-auto max-w-7xl">
        <header className="border-b border-stone-200 pb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
            Vocabulary
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-stone-950">
            我的生词本
          </h1>
          <p className="mt-3 max-w-2xl leading-7 text-stone-600">
            搜索、筛选并回到教材页复习你标记过的生词。
          </p>
        </header>
        <div className="mt-8">
          <VocabularyBrowser entries={entries} units={units} />
        </div>
      </section>
    </main>
  );
}
