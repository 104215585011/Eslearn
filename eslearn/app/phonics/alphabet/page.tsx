import Link from "next/link";
import { AlphabetGrid } from "@/components/Phonics/AlphabetGrid";
import { getAlphabetLetters } from "@/lib/phonicsData";

export default async function AlphabetPage() {
  const letters = await getAlphabetLetters();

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
            El Abecedario
          </h1>
          <p className="mt-3 max-w-2xl leading-7 text-stone-600">
            西班牙语有27个字母，点击任意字母收听发音。
          </p>
        </header>
        <div className="mt-8">
          <AlphabetGrid letters={letters} />
        </div>
      </section>
    </main>
  );
}
