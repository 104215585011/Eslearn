function rotate(items, offset) {
  if (items.length === 0) {
    return [];
  }

  return items.map((_, index) => items[(index + offset) % items.length]);
}

export function buildListenIdentifySession(letters, questionCount = 10) {
  const playableLetters = letters.filter((letter) => Boolean(letter.audio_path));
  const source = playableLetters.length >= 4 ? playableLetters : letters;

  return Array.from({ length: questionCount }, (_, index) => {
    const answer = source[index % source.length];
    const rotated = rotate(letters, index).filter((letter) => letter.id !== answer.id);
    const options = [answer, ...rotated.slice(0, 3)].sort((a, b) =>
      a.letter.localeCompare(b.letter),
    );

    return {
      id: `${answer.id}-${index}`,
      answer,
      options,
    };
  });
}

export function calculatePracticeSummary(responses) {
  const incorrect = responses.filter(
    (response) => response.answer !== response.selected,
  );

  return {
    score: responses.length - incorrect.length,
    total: responses.length,
    incorrect,
  };
}

export function nextReadSpeakPool(letters, rememberedCounts) {
  return letters.flatMap((letter) => {
    const rememberedCount = rememberedCounts[letter.letter] ?? 0;
    const weight = Math.max(1, 4 - rememberedCount);
    return Array.from({ length: weight }, () => letter);
  });
}
