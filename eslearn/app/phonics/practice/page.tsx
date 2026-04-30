import Link from "next/link";
import { PracticeClient } from "@/components/Phonics/PracticeClient";
import { getAlphabetLetters, getPracticeStats } from "@/lib/phonicsData";

export default async function PracticePage() {
  const [letters, stats] = await Promise.all([
    getAlphabetLetters(),
    getPracticeStats(),
  ]);

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-10">
      <section className="mx-auto max-w-5xl">
        <Link
          className="text-sm font-semibold text-blue-700 transition hover:text-blue-900"
          href="/phonics"
        >
          Back to phonics
        </Link>
        <header className="mt-6 border-b border-stone-200 pb-8">
          <h1 className="text-4xl font-semibold tracking-tight text-stone-950">
            音标练习
          </h1>
          <p className="mt-3 max-w-2xl leading-7 text-stone-600">
            通过听音辨字和看字发音，把字母读法练成稳定反应。
          </p>
        </header>
        <div className="mt-8">
          <PracticeClient
            letters={letters}
            masteredLetters={stats.masteredLetters}
          />
        </div>
      </section>
    </main>
  );
}
