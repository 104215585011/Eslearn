"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { VocabularyEntry } from "@/types";

type UnitOption = {
  id: string;
  title: string;
};

type VocabularyBrowserProps = {
  entries: VocabularyEntry[];
  units: UnitOption[];
};

type SortMode = "created" | "unit" | "alpha";

export function VocabularyBrowser({ entries, units }: VocabularyBrowserProps) {
  const [query, setQuery] = useState("");
  const [unitId, setUnitId] = useState("all");
  const [sortMode, setSortMode] = useState<SortMode>("created");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const unitTitle = useMemo(
    () => new Map(units.map((unit) => [unit.id, unit.title])),
    [units],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries
      .filter((entry) => {
        const matchesQuery =
          !needle ||
          entry.word.toLowerCase().includes(needle) ||
          (entry.definition ?? "").toLowerCase().includes(needle);
        const matchesUnit = unitId === "all" || entry.unit_id === unitId;
        return matchesQuery && matchesUnit;
      })
      .sort((a, b) => {
        if (sortMode === "alpha") {
          return a.word.localeCompare(b.word);
        }
        if (sortMode === "unit") {
          return String(a.unit_id).localeCompare(String(b.unit_id));
        }
        return String(b.created_at).localeCompare(String(a.created_at));
      });
  }, [entries, query, sortMode, unitId]);

  const selected = filtered.find((entry) => entry.id === selectedId) ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <section>
        <div className="grid gap-3 rounded-md border border-stone-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_12rem_10rem]">
          <input
            className="h-10 rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-blue-500"
            placeholder="搜索词语或释义"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            className="h-10 rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-blue-500"
            value={unitId}
            onChange={(event) => setUnitId(event.target.value)}
          >
            <option value="all">全部单元</option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.title}
              </option>
            ))}
          </select>
          <select
            className="h-10 rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-blue-500"
            value={sortMode}
            onChange={(event) => setSortMode(event.target.value as SortMode)}
          >
            <option value="created">按添加时间</option>
            <option value="unit">按单元</option>
            <option value="alpha">按字母</option>
          </select>
        </div>

        <div className="mt-4 overflow-hidden rounded-md border border-stone-200 bg-white shadow-sm">
          {filtered.length ? (
            filtered.map((entry) => (
              <button
                key={entry.id}
                className="flex w-full items-start justify-between gap-4 border-b border-stone-100 px-4 py-4 text-left transition last:border-b-0 hover:bg-blue-50"
                type="button"
                onClick={() => setSelectedId(entry.id)}
              >
                <div>
                  <h2 className="font-semibold text-stone-950">{entry.word}</h2>
                  {entry.definition ? (
                    <p className="mt-1 text-sm text-stone-600">{entry.definition}</p>
                  ) : null}
                </div>
                <div className="shrink-0 text-right text-xs text-stone-500">
                  <p>{entry.unit_id ? unitTitle.get(entry.unit_id) ?? "未知单元" : "未知单元"}</p>
                  <p>p.{entry.page_num ?? 1}</p>
                </div>
              </button>
            ))
          ) : (
            <div className="px-4 py-10 text-center text-sm text-stone-500">
              没有找到匹配的生词。
            </div>
          )}
        </div>
      </section>

      <aside className="rounded-md border border-stone-200 bg-white p-5 shadow-sm lg:sticky lg:top-20 lg:h-fit">
        {selected ? (
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">
              Vocabulary
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-stone-950">
              {selected.word}
            </h2>
            {selected.definition ? (
              <p className="mt-3 leading-7 text-stone-700">{selected.definition}</p>
            ) : null}
            {selected.context_sentence ? (
              <p className="mt-4 border-l-2 border-blue-600 pl-3 text-sm italic leading-6 text-stone-600">
                {selected.context_sentence}
              </p>
            ) : null}
            {selected.notes ? (
              <p className="mt-4 text-sm leading-6 text-stone-500">{selected.notes}</p>
            ) : null}
            <Link
              className="mt-5 inline-flex h-10 items-center rounded-md bg-stone-950 px-4 text-sm font-semibold text-white"
              href={`/textbook/${selected.unit_id ?? "test-id"}/${selected.page_num ?? 1}`}
            >
              跳回教材
            </Link>
          </div>
        ) : (
          <p className="text-sm leading-6 text-stone-500">
            选择一个生词查看例句、备注和来源页码。
          </p>
        )}
      </aside>
    </div>
  );
}
