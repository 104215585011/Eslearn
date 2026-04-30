import Link from "next/link";
import { getPracticeStats } from "@/lib/phonicsData";

const MODULES = [
  {
    title: "字母表",
    description: "从 27 个西语字母开始，建立稳定的发音入口。",
    href: "/phonics/alphabet",
  },
  {
    title: "音节规则",
    description: "用音节拆分理解开音节、重音和二重元音。",
    href: "/phonics/syllables",
  },
  {
    title: "音标练习",
    description: "通过听音辨字和看字发音巩固字母读法。",
    href: "/phonics/practice",
  },
];

export default async function PhonicsPage() {
  const stats = await getPracticeStats();

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-10">
      <section className="mx-auto max-w-6xl">
        <header className="border-b border-stone-200 pb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
            Phonics
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-stone-950">
            语音入门
          </h1>
          <p className="mt-3 max-w-2xl leading-7 text-stone-600">
            先把字母、音节和发音反馈练稳，再进入教材阅读会轻松很多。
          </p>
        </header>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {MODULES.map((item) => (
            <Link
              key={item.href}
              className="rounded-md border border-stone-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md"
              href={item.href}
            >
              <h2 className="text-xl font-semibold text-stone-950">{item.title}</h2>
              <p className="mt-3 min-h-14 text-sm leading-6 text-stone-600">
                {item.description}
              </p>
              <div className="mt-6 h-2 rounded-full bg-stone-200">
                <div
                  className="h-2 rounded-full bg-blue-700"
                  style={{
                    width:
                      item.href === "/phonics/practice"
                        ? `${(stats.masteredLetters / stats.totalLetters) * 100}%`
                        : "0%",
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-stone-500">
                {item.href === "/phonics/practice"
                  ? `${stats.masteredLetters} / ${stats.totalLetters} 已掌握`
                  : "准备开始"}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
