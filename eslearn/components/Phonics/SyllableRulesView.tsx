"use client";

import { useState } from "react";
import { Howl } from "howler";
import type { SyllableRule } from "@/types";

type SyllableRulesViewProps = {
  rules: SyllableRule[];
};

export function SyllableRulesView({ rules }: SyllableRulesViewProps) {
  const [activeWord, setActiveWord] = useState<string | null>(null);

  function playExample(word: string, audioPath?: string | null) {
    setActiveWord(word);
    if (audioPath) {
      new Howl({
        src: [audioPath],
        html5: true,
        onend: () => setActiveWord(null),
      }).play();
      return;
    }

    window.setTimeout(() => setActiveWord(null), 900);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[14rem_1fr]">
      <aside className="lg:sticky lg:top-6 lg:h-fit">
        <nav className="rounded-md border border-stone-200 bg-white p-3 shadow-sm">
          {rules.map((rule) => (
            <a
              key={rule.id}
              className="block rounded px-3 py-2 text-sm font-medium text-stone-600 transition hover:bg-blue-50 hover:text-blue-700"
              href={`#rule-${rule.id}`}
            >
              {rule.rule_title}
            </a>
          ))}
        </nav>
      </aside>
      <section className="space-y-5">
        {rules.map((rule) => (
          <article
            key={rule.id}
            className="scroll-mt-6 rounded-md border border-stone-200 bg-white p-6 shadow-sm"
            id={`rule-${rule.id}`}
          >
            <h2 className="text-2xl font-semibold text-stone-950">
              {rule.rule_title}
            </h2>
            <p className="mt-3 leading-7 text-stone-600">
              {rule.rule_description}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {(rule.example_words ?? []).map((example) => (
                <button
                  key={example.word}
                  className="rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-medium text-stone-800 transition hover:border-blue-400 hover:bg-blue-50"
                  type="button"
                  onClick={() => playExample(example.word, example.audio_path)}
                >
                  <span className="mr-2 text-blue-700">Play</span>
                  {renderSyllables(example.word, activeWord === example.word)}
                </button>
              ))}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

function renderSyllables(word: string, active: boolean) {
  return word.split("·").map((syllable, index, all) => (
    <span
      key={`${syllable}-${index}`}
      className={
        active
          ? index % 2 === 0
            ? "text-blue-700"
            : "text-emerald-700"
          : ""
      }
    >
      {syllable}
      {index < all.length - 1 ? "·" : ""}
    </span>
  ));
}
