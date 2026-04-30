import Link from "next/link";
import { SyllableRulesView } from "@/components/Phonics/SyllableRulesView";
import { getSyllableRules } from "@/lib/phonicsData";

export default async function SyllablesPage() {
  const rules = await getSyllableRules();

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-10">
      <section className="mx-auto max-w-6xl">
        <Link
          className="text-sm font-semibold text-blue-700 transition hover:text-blue-900"
          href="/phonics"
        >
          Back to phonics
        </Link>
        <header className="mt-6 border-b border-stone-200 pb-8">
          <h1 className="text-4xl font-semibold tracking-tight text-stone-950">
            音节规则
          </h1>
          <p className="mt-3 max-w-2xl leading-7 text-stone-600">
            用几个核心规则理解西语单词如何切分和重读。
          </p>
        </header>
        <div className="mt-8">
          <SyllableRulesView rules={rules} />
        </div>
      </section>
    </main>
  );
}
