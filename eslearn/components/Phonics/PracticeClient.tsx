"use client";

import { useMemo, useState } from "react";
import { Howl } from "howler";
import { createClient } from "@/lib/supabase/client";
import {
  buildListenIdentifySession,
  calculatePracticeSummary,
  nextReadSpeakPool,
} from "@/lib/phonicsPractice";
import type { AlphabetLetter, PracticeExerciseType } from "@/types";

type PracticeClientProps = {
  letters: AlphabetLetter[];
  masteredLetters: number;
};

type Response = {
  questionId: number;
  answer: string;
  selected: string;
};

export function PracticeClient({
  letters,
  masteredLetters,
}: PracticeClientProps) {
  const [mode, setMode] = useState<PracticeExerciseType>("listen_identify");
  const [responses, setResponses] = useState<Response[]>([]);
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const [rememberedCounts, setRememberedCounts] = useState<Record<string, number>>(
    {},
  );
  const [readIndex, setReadIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  const listenSession = useMemo(
    () => buildListenIdentifySession(letters, 10),
    [letters],
  );
  const readPool = useMemo(
    () => nextReadSpeakPool(letters, rememberedCounts),
    [letters, rememberedCounts],
  );
  const currentListen = listenSession[responses.length];
  const currentRead = readPool[readIndex % Math.max(readPool.length, 1)];
  const summary =
    responses.length === listenSession.length
      ? calculatePracticeSummary(responses)
      : null;

  async function recordPractice(
    exerciseType: PracticeExerciseType,
    questionId: number,
    isCorrect: boolean,
  ) {
    const supabase = createClient();
    if (!supabase) {
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return;
    }

    await supabase.from("practice_records").insert({
      user_id: user.id,
      exercise_type: exerciseType,
      question_id: questionId,
      is_correct: isCorrect,
    });
  }

  function play(letter: AlphabetLetter) {
    if (!letter.audio_path) {
      return;
    }

    new Howl({ src: [letter.audio_path], html5: true }).play();
  }

  async function chooseListen(option: AlphabetLetter) {
    if (!currentListen || selectedLetter) {
      return;
    }

    const isCorrect = option.id === currentListen.answer.id;
    setSelectedLetter(option.letter);
    await recordPractice("listen_identify", currentListen.answer.id, isCorrect);
    window.setTimeout(() => {
      setResponses((current) => [
        ...current,
        {
          questionId: currentListen.answer.id,
          answer: currentListen.answer.letter,
          selected: option.letter,
        },
      ]);
      setSelectedLetter(null);
    }, 650);
  }

  async function rateRead(remembered: boolean) {
    if (!currentRead) {
      return;
    }

    await recordPractice("read_pronounce", currentRead.id, remembered);
    setRememberedCounts((current) => ({
      ...current,
      [currentRead.letter]: (current[currentRead.letter] ?? 0) + (remembered ? 1 : 0),
    }));
    setShowAnswer(false);
    setReadIndex((current) => current + 1);
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between text-sm text-stone-600">
          <span>已掌握字母</span>
          <span>
            {masteredLetters} / {letters.length}
          </span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-stone-200">
          <div
            className="h-2 rounded-full bg-blue-700 transition-all"
            style={{ width: `${(masteredLetters / letters.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="inline-flex rounded-md border border-stone-200 bg-white p-1">
        <button
          className={tabClass(mode === "listen_identify")}
          type="button"
          onClick={() => setMode("listen_identify")}
        >
          Listen & Identify
        </button>
        <button
          className={tabClass(mode === "read_pronounce")}
          type="button"
          onClick={() => setMode("read_pronounce")}
        >
          Read & Speak
        </button>
      </div>

      {mode === "listen_identify" ? (
        <section className="rounded-md border border-stone-200 bg-white p-6 shadow-sm">
          {summary ? (
            <Summary
              score={summary.score}
              total={summary.total}
              incorrect={summary.incorrect}
              onRestart={() => setResponses([])}
            />
          ) : currentListen ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-stone-950">
                  第 {responses.length + 1} / 10 题
                </h2>
                <button
                  className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
                  disabled={!currentListen.answer.audio_path}
                  type="button"
                  onClick={() => play(currentListen.answer)}
                >
                  播放发音
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                {currentListen.options.map((option) => {
                  const isSelected = selectedLetter === option.letter;
                  const isCorrect = option.id === currentListen.answer.id;
                  return (
                    <button
                      key={option.id}
                      className={[
                        "rounded-md border px-5 py-6 text-3xl font-semibold transition",
                        isSelected
                          ? isCorrect
                            ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                            : "border-red-500 bg-red-50 text-red-700"
                          : "border-stone-200 bg-stone-50 text-stone-950 hover:border-blue-400",
                      ].join(" ")}
                      type="button"
                      onClick={() => chooseListen(option)}
                    >
                      {option.letter}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>
      ) : (
        <section className="rounded-md border border-stone-200 bg-white p-6 text-center shadow-sm">
          {currentRead ? (
            <div className="mx-auto max-w-md">
              <p className="text-sm font-medium uppercase tracking-[0.16em] text-blue-700">
                Read aloud
              </p>
              <h2 className="mt-4 text-7xl font-semibold text-stone-950">
                {currentRead.letter}
              </h2>
              {!showAnswer ? (
                <button
                  className="mt-6 rounded-md bg-stone-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-stone-800"
                  type="button"
                  onClick={() => {
                    setShowAnswer(true);
                    play(currentRead);
                  }}
                >
                  我知道怎么读
                </button>
              ) : (
                <div className="mt-6 space-y-4">
                  <p className="text-lg font-semibold text-blue-700">
                    {currentRead.name}
                  </p>
                  <p className="text-sm leading-6 text-stone-600">
                    {currentRead.sound_description ?? "跟读字母名称，保持元音清晰稳定。"}
                  </p>
                  <div className="flex justify-center gap-3">
                    <button
                      className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
                      type="button"
                      onClick={() => rateRead(true)}
                    >
                      记住了
                    </button>
                    <button
                      className="rounded-md border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700"
                      type="button"
                      onClick={() => rateRead(false)}
                    >
                      再来一次
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}

function tabClass(active: boolean) {
  return [
    "rounded px-4 py-2 text-sm font-semibold transition",
    active ? "bg-blue-700 text-white" : "text-stone-600 hover:bg-stone-100",
  ].join(" ");
}

function Summary({
  score,
  total,
  incorrect,
  onRestart,
}: {
  score: number;
  total: number;
  incorrect: Response[];
  onRestart: () => void;
}) {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium uppercase tracking-[0.16em] text-blue-700">
          Session complete
        </p>
        <h2 className="mt-2 text-3xl font-semibold text-stone-950">
          {score} / {total}
        </h2>
      </div>
      {incorrect.length ? (
        <div className="rounded-md bg-stone-50 p-4 text-left">
          <h3 className="text-sm font-semibold text-stone-900">错误回顾</h3>
          <div className="mt-3 space-y-2 text-sm text-stone-600">
            {incorrect.map((item) => (
              <p key={item.questionId}>
                正确：{item.answer}，你的选择：{item.selected}
              </p>
            ))}
          </div>
        </div>
      ) : null}
      <button
        className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
        type="button"
        onClick={onRestart}
      >
        再做一组
      </button>
    </div>
  );
}
