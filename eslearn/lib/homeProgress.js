function countByUnit(items) {
  return items.reduce((counts, item) => {
    if (!item.unit_id) {
      return counts;
    }

    counts.set(item.unit_id, (counts.get(item.unit_id) ?? 0) + 1);
    return counts;
  }, new Map());
}

function noteHasContent(note) {
  return Boolean(note?.free_note || note?.summary);
}

export function buildUnitCards({ units, progress, vocabulary, notes }) {
  const progressByUnit = new Map(progress.map((item) => [item.unit_id, item]));
  const vocabCounts = countByUnit(vocabulary);
  const notesByUnit = new Map(notes.map((item) => [item.unit_id, item]));

  return units.map((unit) => {
    const unitProgress = progressByUnit.get(unit.id);
    const totalPages = unit.total_pages ?? 1;
    const currentPage = Math.min(unitProgress?.last_page ?? 1, totalPages);

    return {
      id: unit.id,
      title: unit.title,
      subtitle: unit.subtitle ?? "",
      level: unit.level ?? "A1",
      coverColor: unit.cover_color ?? "#2E75B6",
      totalPages,
      currentPage,
      vocabCount: vocabCounts.get(unit.id) ?? 0,
      hasNotes: noteHasContent(notesByUnit.get(unit.id)),
      estimatedMinutes: unit.estimated_minutes ?? 60,
      updatedAt: unitProgress?.updated_at ?? null,
    };
  });
}

export function buildHomeSummary(cards, practiceCompleted) {
  const recentUnit = cards
    .filter((card) => Boolean(card.updatedAt))
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0] ?? null;

  return {
    studiedUnits: cards.filter((card) => card.currentPage > 1 || card.updatedAt).length,
    totalUnits: cards.length,
    totalVocabulary: cards.reduce((sum, card) => sum + card.vocabCount, 0),
    practiceCompleted,
    recentUnit,
  };
}
