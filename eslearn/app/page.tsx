import Link from "next/link";
import { UnitCard } from "@/components/Home/UnitCard";
import { buildHomeSummary, buildUnitCards } from "@/lib/homeProgress";
import { createClient } from "@/lib/supabase/server";
import type { Unit } from "@/types";

type ProgressRow = {
  unit_id: string | null;
  last_page: number | null;
  updated_at: string | null;
};

type VocabularyRow = {
  unit_id: string | null;
};

type NoteRow = {
  unit_id: string;
  free_note: Record<string, unknown> | null;
  summary: Record<string, unknown> | null;
};

type UnitCardData = {
  id: string;
  title: string;
  subtitle: string;
  level: string;
  coverColor: string;
  totalPages: number;
  currentPage: number;
  vocabCount: number;
  hasNotes: boolean;
  estimatedMinutes: number;
  updatedAt: string | null;
};

type HomeSummary = {
  studiedUnits: number;
  totalUnits: number;
  totalVocabulary: number;
  practiceCompleted: number;
  recentUnit: UnitCardData | null;
};

async function getHomeData() {
  const supabase = createClient();

  if (!supabase) {
    return {
      cards: [],
      summary: {
        studiedUnits: 0,
        totalUnits: 0,
        totalVocabulary: 0,
        practiceCompleted: 0,
        recentUnit: null,
      },
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [unitsResult, progressResult, vocabularyResult, notesResult, practiceResult] =
    await Promise.all([
      supabase
        .from("units")
        .select(
          "id,title,subtitle,pdf_path,total_pages,cover_color,level,estimated_minutes,created_at",
        )
        .order("created_at", { ascending: true }),
      supabase
        .from("reading_progress")
        .select("unit_id,last_page,updated_at")
        .eq("user_id", user?.id ?? "00000000-0000-0000-0000-000000000000")
        .order("updated_at", { ascending: false }),
      supabase
        .from("vocabulary")
        .select("unit_id")
        .eq("user_id", user?.id ?? "00000000-0000-0000-0000-000000000000"),
      supabase
        .from("notes")
        .select("unit_id,free_note,summary")
        .eq("user_id", user?.id ?? "00000000-0000-0000-0000-000000000000"),
      supabase
        .from("practice_records")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user?.id ?? "00000000-0000-0000-0000-000000000000"),
    ]);

  if (unitsResult.error) {
    console.error("Failed to load units", unitsResult.error);
  }
  if (progressResult.error) {
    console.error("Failed to load reading progress", progressResult.error);
  }
  if (vocabularyResult.error) {
    console.error("Failed to load vocabulary counts", vocabularyResult.error);
  }
  if (notesResult.error) {
    console.error("Failed to load note status", notesResult.error);
  }
  if (practiceResult.error) {
    console.error("Failed to load practice count", practiceResult.error);
  }

  const cards = buildUnitCards({
    units: (unitsResult.data ?? []) as Unit[],
    progress: (progressResult.data ?? []) as ProgressRow[],
    vocabulary: (vocabularyResult.data ?? []) as VocabularyRow[],
    notes: (notesResult.data ?? []) as NoteRow[],
  }) as UnitCardData[];

  return {
    cards,
    summary: buildHomeSummary(cards, practiceResult.count ?? 0) as HomeSummary,
  };
}

export default async function Home() {
  const { cards, summary } = await getHomeData();
  const recentUnit = summary.recentUnit ?? cards[0] ?? null;

  return (
    <main className="min-h-screen bg-stone-50">
      <section className="mx-auto grid w-full max-w-7xl gap-8 px-6 py-10 lg:grid-cols-[1fr_14rem]">
        <div>
          <header className="border-b border-stone-200 pb-8">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
              EsLearn
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-stone-950">
              你的西班牙语学习空间
            </h1>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <Metric value={`${summary.studiedUnits}/${summary.totalUnits}`} label="已学单元" />
              <Metric value={String(summary.totalVocabulary)} label="生词总数" />
              <Metric value={String(summary.practiceCompleted)} label="练习完成数" />
            </div>
          </header>

          <section className="mt-8 rounded-md border border-stone-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-stone-950">继续学习</h2>
                {recentUnit ? (
                  <p className="mt-2 text-sm text-stone-600">
                    {summary.recentUnit ? recentUnit.title : "从第一单元开始"} · 上次到第{" "}
                    {recentUnit.currentPage} 页
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-stone-600">
                    添加 units 数据后，这里会显示最近学习的单元。
                  </p>
                )}
              </div>
              {recentUnit ? (
                <Link
                  className="inline-flex h-10 items-center justify-center rounded-md bg-stone-950 px-4 text-sm font-semibold text-white transition hover:bg-stone-800"
                  href={`/textbook/${recentUnit.id}/${recentUnit.currentPage}`}
                >
                  继续
                </Link>
              ) : null}
            </div>
          </section>

          <section className="mt-8">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-stone-950">所有单元</h2>
                <p className="mt-1 text-sm text-stone-600">
                  按进度、生词和笔记状态快速回到教材。
                </p>
              </div>
            </div>
            {cards.length ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {cards.map((card) => (
                  <UnitCard key={card.id} {...card} />
                ))}
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-stone-300 bg-white px-5 py-10 text-center">
                <h2 className="text-base font-semibold text-stone-900">暂无单元</h2>
                <p className="mt-2 text-sm text-stone-600">
                  连接 Supabase 并添加 units 数据后，章节目录会显示在这里。
                </p>
              </div>
            )}
          </section>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-md border border-stone-200 bg-white p-3 shadow-sm">
            <QuickLink href="/phonics" label="语音入门" />
            <QuickLink href="/vocabulary" label="我的生词本" />
            <QuickLink href="/notes" label="我的笔记" />
          </div>
        </aside>
      </section>
    </main>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-md border border-stone-200 bg-white p-5 shadow-sm">
      <div className="text-3xl font-semibold text-stone-950">{value}</div>
      <div className="mt-1 text-sm text-stone-500">{label}</div>
    </div>
  );
}

function QuickLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      className="block rounded px-3 py-2 text-sm font-semibold text-stone-700 transition hover:bg-blue-50 hover:text-blue-700"
      href={href}
    >
      {label}
    </Link>
  );
}
